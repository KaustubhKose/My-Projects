import os
import tempfile
import time
import unittest
from datetime import datetime, timedelta
from unittest.mock import patch

from fastapi.testclient import TestClient

import engine
import server
import tracking
from fastapi import HTTPException, WebSocketDisconnect

SCENARIO = dict(symptoms='Chest pain', age=25, bp=120, oxygen=84, pulse=122,
                temperature=99, area='Dharampeth')


class Rules(unittest.TestCase):
    def test_training_data_migration(self):
        s=engine.initial()
        engine.populate(s)
        self.assertEqual(len(s["history"]),10)
        for h in s["hospitals"]:
            self.assertTrue(any(i["hospital"]==h["id"] for i in s["appointments"]))
            self.assertTrue(any(i["hospital"]==h["id"] for i in s["records"]))

    def test_discard_invalid_device_samples(self):
        valid=dict(timestamp=time.time(),lat=21.1,lng=79.2,accuracy=8)
        fix=tracking.sample(valid,None)
        with self.assertRaises(HTTPException):
            tracking.sample(valid,fix)
        for changes in [dict(lat=-91),dict(lng=181),dict(timestamp=time.time()-80),dict(accuracy=-5)]:
            with self.assertRaises(HTTPException):
                tracking.sample(dict(valid,**changes),None)

    def test_severity(self):
        self.assertEqual(engine.triage(SCENARIO)['level'], 'Critical')
        stable = dict(SCENARIO, symptoms='observation', pulse=80, oxygen=98)
        self.assertEqual(engine.triage(stable)['level'], 'Stable')
        for symptom in ['chemical burn', 'shortness of breath']:
            self.assertEqual(engine.triage(dict(stable, symptoms=symptom))['level'], 'Urgent')

    def test_specialty_affects_ranking(self):
        s = engine.initial()
        a = engine.rank(s, engine.LOCATIONS['Dharampeth'], 'cardiology')
        b = engine.rank(s, engine.LOCATIONS['Dharampeth'], 'Neurology')
        self.assertEqual(engine.select(a,0)['parts']['specialty'], 10)
        self.assertEqual(engine.select(b,2)['parts']['specialty'], 10)
        self.assertLess(engine.select(a,2)['score'], engine.select(b,2)['score'])

    def test_peak_and_limits(self):
        self.assertLess(engine.wait(6,70,10),engine.wait(6,70,11))
        self.assertEqual(engine.wait(0,0,11),5)
        self.assertEqual(engine.wait(200,90,11),120)

    def test_escalation_and_tracking(self):
        s=engine.initial()
        engine.change(s,'patient','patient','Demo','dispatch',SCENARIO)
        c=s['case']
        self.assertEqual(c['vehicle'],0)
        engine.change(s,'ambulance','ambulance','Demo','decline',
                      dict(case=c['id'],vehicle=0,stage='Assigned'))
        self.assertEqual(c['vehicle'],1)
        c['deadline']=0
        engine.tick(s)
        self.assertIsNone(c['vehicle'])
        engine.change(s,'ambulance','ambulance','Demo','retry',dict(case=c['id']))
        engine.change(s,'ambulance','ambulance','Demo','advance',
                      dict(case=c['id'],vehicle=0,stage='Assigned'))
        start=c['pos']
        remaining=c['eta']
        engine.tick(s)
        self.assertGreater(engine.distance(start,c['pos']),0)
        self.assertLess(c['eta'],remaining)
        for _ in range(500):
            if c['pos']==c['pickup']:
                break
            engine.tick(s)
        self.assertEqual(c['pos'],c['pickup'])
        self.assertEqual(c['eta'],0)


class API(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        db=patch.object(server,'DB',os.path.join(tmp.name,'demo.sqlite'))
        db.start()
        self.addCleanup(db.stop)
        server.sessions.clear()
        self.client=self.enterContext(TestClient(server.app))
        self.patient=self.login('patient')

    def login(self, user, register=False):
        r=self.client.post('/api/login',json=dict(user=user,password=user+'123',register=register,name=user))
        self.assertEqual(r.status_code,200,r.text)
        return {'Authorization':r.json()['token']}

    def state(self, auth=None):
        return self.client.get('/api/state',headers=auth or self.patient).json()

    def act(self, name, body, auth=None, status=200):
        r=self.client.post('/api/action/'+name,json=body,headers=auth or self.patient)
        self.assertEqual(r.status_code,status,r.text)

    def dispatch(self):
        self.act('otp',{'otp':'123456'})
        self.act('dispatch',SCENARIO)
        return self.state()['case']

    def test_login_and_otp(self):
        self.assertEqual(self.client.get('/api/state').status_code,401)
        self.assertEqual(self.client.post('/api/login',json=dict(user='patient',password='wrong')).status_code,401)
        self.act('otp',dict(otp='999999'),status=400)
        self.act('dispatch',SCENARIO,status=403)
        self.dispatch()
        self.act('dispatch',SCENARIO,status=403)

    def test_device_access_and_privacy(self):
        c=self.dispatch()
        driver=self.login('ambulance')
        other=self.login('patient-two', True)
        hello=dict(key=driver['Authorization'],case=c['id'],vehicle=c['vehicle'])
        with self.client.websocket_connect('/api/track') as ws:
            ws.send_json(hello)
            with self.assertRaises(WebSocketDisconnect):
                ws.receive_json()
        self.act('advance',dict(case=c['id'],vehicle=c['vehicle'],stage='Assigned'),driver)
        for denied in [dict(hello,key=self.patient['Authorization']),dict(hello,vehicle=991)]:
            with self.client.websocket_connect('/api/track') as ws:
                ws.send_json(denied)
                with self.assertRaises(WebSocketDisconnect):
                    ws.receive_json()
        with self.client.websocket_connect('/api/track') as ws:
            ws.send_json(hello)
            self.assertTrue(ws.receive_json()['ready'])
            ws.send_json(dict(timestamp=time.time(),lat=21.14123,lng=79.09123,accuracy=15))
            self.assertTrue(ws.receive_json()['received'])
            self.assertEqual(self.state()['case']['gps']['pos'],[21.14123,79.09123])
            self.assertIsNone(self.state(other)['case'])
            self.assertNotIn('gps',server.current()['case'])
            self.client.post('/api/logout',headers=driver)
            self.assertNotIn('gps',self.state()['case'])

    def test_roles_and_private_data(self):
        c=self.dispatch()
        other=self.login('someone',True)
        self.assertIsNone(self.state(other)['case'])
        self.assertFalse(self.state(other)['records'])
        self.act('cancel',dict(case=c['id']),other,400)
        self.act('advance',dict(case=c['id']),status=403)
        self.act('stock',dict(hospital=0,id=0,qty=5),status=403)
        self.act('override',dict(case=c['id'],level='Stable',reason='test'),status=403)

    def test_resource_reservation_and_cancellation(self):
        c=self.dispatch()
        h=self.login('hospital')
        assignment=dict(case=c['id'],bed='ER-1',doctor=0,kit=0)
        self.act('ack',assignment,h)
        self.act('ack',assignment,h,409)
        self.act('bed',dict(hospital=c['hospital'],bed='ER-1'),h,400)
        self.act('cancel',dict(case=c['id']))
        site=engine.select(self.state()['hospitals'],c['hospital'])
        self.assertEqual(site['beds']['ER-1'],'Free')
        self.assertEqual(site['stock'][0]['qty'],14)

    def test_booking_limit_and_rollback(self):
        date=(datetime.now()+timedelta(days=2)).date().isoformat()
        appointment=dict(date=date,slot='11:00',hospital=0,doctor=0)
        for token,user in enumerate(['guest1','guest2','guest3'],1):
            auth=self.login(user,True)
            self.act('book',appointment,auth)
            self.assertEqual(self.state(auth)['appointments'][0]['token'],token)
        self.act('book',appointment,status=409)
        self.act('reschedule',dict(appointment,id=1),status=409)
        self.assertEqual(self.state()['appointments'][0]['status'],'Booked')

    def test_stale_driver_action_and_audit(self):
        c=self.dispatch()
        admin=self.login('admin')
        driver=self.login('ambulance')
        self.act('override',dict(case=c['id'],level='Urgent',reason='Training'),admin)
        self.assertEqual(self.state(admin)['audit'][0]['previous'],'Critical')
        update=dict(case=c['id'],vehicle=c['vehicle'],stage='Assigned')
        self.act('advance',update,driver)
        self.act('advance',update,driver,409)
        self.assertEqual(self.state()['case']['stage'],'En route')
