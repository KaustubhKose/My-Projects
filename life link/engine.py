"""Educational simulation of chapters 3 and 5. Never use for clinical decisions."""
import math
import secrets
import time
import json
from pathlib import Path
from datetime import datetime, timedelta

from fastapi import HTTPException
from fixtures import populate

ROUTES = json.loads(Path(__file__).with_name("routes.json").read_text(encoding="utf-8"))

ROLES = ("patient", "hospital", "ambulance", "admin")
DEMO_NAMES = ("Aarav Mehta", "Hospital desk", "Driver team", "City administrator")
LOCATIONS = {"Dharampeth": [21.145, 79.063], "Civil Lines": [21.155, 79.074],
             "Sadar": [21.167, 79.082], "Sitabuldi": [21.139, 79.084],
             "Ramdaspeth": [21.136, 79.069]}
LEVELS = ("Stable", "Urgent", "Critical")
STAGES = ["Requested", "Verified", "Dispatching", "Assigned", "Accepted", "En route",
          "At scene", "Patient onboard", "To hospital", "Arrived", "Completed", "Cancelled"]
STEPS = ["Bed allocated", "Doctor notified", "Medicines prepared", "Blood prepared", "Room ready"]
RULES = [
    ("chest pain|heart attack|palpitations|cardiac|left arm", "Cardiology", "Cardiac alert"),
    ("breath|suffocat|wheez|asthma|chok", "Pulmonology", "Respiratory alert"),
    ("unconscious|faint|stroke|seizure|paralysis|slur", "Neurology", "Stroke alert"),
    ("bleed|accident|trauma|fracture|bone|crash", "Trauma Surgery", "Trauma alert"),
    ("burn|fire|acid|chemical", "Burn Care", "Burn alert"),
]


def require(test, message="Invalid request", code=400):
    if not test:
        raise HTTPException(code, message)


def field(data, key, limit=160):
    v = data.get(key)
    require(isinstance(v, str) and 0 < len(v.strip()) <= limit, f"Check {key} (1–{limit} characters).")
    return v.strip()


def number(data, key, low, high):
    try:
        v = float(data.get(key))
    except (ValueError, TypeError):
        raise HTTPException(400, f"Enter a number for {key}.")
    require(low <= v <= high, f"{key} must be between {low} and {high}.")
    return v


def select(items, key):
    result = next((i for i in items if i['id'] == key), None)
    require(result, "Item unavailable. Refresh and try again.", 404)
    return result


def distance(a, b):
    x, y = map(math.radians, a)
    u, v = map(math.radians, b)
    h = math.sin((x-u)/2)**2 + math.cos(x)*math.cos(u)*math.sin((y-v)/2)**2
    return round(12742 * math.asin(math.sqrt(min(h, 1))), 2)


def wait(queue, load, hour):
    peak = 11 <= hour < 15 or 17 <= hour < 23
    return max(5, min(120, round((4.2*queue + .22*load)*(1.35 if peak else .9))))


def triage(d):
    text = field(d, 'symptoms', 500).lower()
    specialty, protocol = next(((s, p) for words, s, p in RULES
                                if any(w in text for w in words.split('|'))),
                               ("Emergency Medicine", "General alert"))
    oxygen = number(d, 'oxygen', 0, 100)
    pulse = number(d, 'pulse', 0, 300)
    bp = number(d, 'bp', 0, 300)
    temp = number(d, 'temperature', 70, 115)
    age = number(d, 'age', 0, 125)
    factors = {
        'Baseline': .30,
        'Oxygen': .45 if oxygen < 88 else .30 if oxygen < 93 else .15 if oxygen < 95 else 0,
        'Pulse': .35 if pulse > 135 or pulse < 42 else .2 if pulse > 115 or pulse < 50 else 0,
        'Systolic BP': .30 if bp < 85 or bp > 195 else .15 if bp < 95 or bp > 165 else 0,
        'Temperature': .20 if temp > 103.5 or temp < 94.5 else 0,
        'Age': .12 if age > 65 or age < 5 else 0,
        'Keywords': .30 if any(k in text for k in
           'chest pain|unconscious|stroke|bleeding|cardiac|chok|attack'.split('|')) else 0,
    }
    if specialty in ("Burn Care", "Pulmonology"):
        factors["Intent minimum"] = round(max(0, .38-sum(factors.values())), 2)
    score = round(min(.99, sum(factors.values())), 2)
    level = 2 if score >= .68 else 1 if score >= .38 else 0
    return dict(level=LEVELS[level], original=LEVELS[level], specialty=specialty, protocol=protocol,
                score=score, factors={k:v for k,v in factors.items() if v}, wait=[25,12,5][level],
                vitals=dict(oxygen=oxygen, pulse=pulse, bp=bp, temperature=temp, age=age))


def rank(state, point, specialty="Emergency Medicine"):
    ranked = []
    for h in state["hospitals"]:
        km = distance(point, h["pos"])
        er, icu = (sum(k.startswith(t) and s == "Free" for k,s in h["beds"].items())
                   for t in ("ER", "ICU"))
        load = round(100 * (1 - (er+icu)/len(h['beds'])))
        queue = h["queue"] + sum(i["hospital"] == h["id"] and i["status"] == "Booked"
                and i["date"] == datetime.now().date().isoformat() for i in state["appointments"])
        minutes = wait(queue, load, datetime.now().hour)
        match = any(d["on"] and d["specialty"].casefold() == specialty.casefold() for d in h["doctors"])
        parts = dict(distance=max(0, round(25-2.2*km)), wait=max(2, round(20-.3*minutes)),
                     ER=min(20, er*4), ICU=min(15, icu*5),
                     specialty=10 if match else 7 if h["trauma"] else 4,
                     load=max(1, min(10, round(10-.18*(load-40)))))
        ranked.append(dict(h, km=km, er=er, icu=icu, load=load, minutes=minutes, parts=parts,
                           forecast=[wait(queue, load, (datetime.now().hour+n)%24) for n in range(1,7)],
                           score=max(45, min(99, sum(parts.values())))))
    return sorted(ranked, key=lambda h: -h["score"])


def initial():
    hospitals = []
    names = ["Meridian Medical Centre", "Lotus Heart Institute", "Summit Hospital",
             "Orchid Multispeciality", "City Central Hospital"]
    for i, (name, area) in enumerate(zip(names, LOCATIONS)):
        x,y = LOCATIONS[area]
        beds = {f"{kind}-{n+1}": "Free" if n < free else "Occupied"
                for kind, total, free in [('ER', 10, [5,4,6,3,5][i]), ('ICU', 6, [3,4,2,3,1][i])]
                for n in range(total)}
        doctors = [dict(id=j, name='Dr. '+["Meera Rao","Kabir Shah","Siya Desai","Rehan Ali",
                     "Maya Sen","Neel Kale","Ira Patel","Amit Roy","Riya Das","Ved Joshi"][2*i+j],
                     specialty=s, fee=500+i*50+j*200, on=True)
                   for j,s in enumerate(["Emergency Medicine", RULES[i][1]])]
        hospitals.append(dict(id=i, name=name, pos=[x+.006,y+.004], area=area, trauma=i in (0,2),
             beds=beds, doctors=doctors, queue=i%3+1, accepting=True,
             stock=[dict(id=0,name="Emergency kit",qty=14),dict(id=1,name="Trauma kit",qty=4),
                    dict(id=2,name="Resuscitation kit",qty=8)]))
    bases = [[21.159,79.059], [21.161,79.094], [21.147,79.095], [21.134,79.079]]
    fleet = [dict(id=i, name=n, pos=bases[i], kind="BLS" if i==2 else "ALS",
                  online=True, verified=i<3) for i,n in enumerate(
                  ["Rescue Alpha-1","Rescue Bravo-2","Rescue Delta-3","Rescue Echo-4"])]
    tomorrow = (datetime.now()+timedelta(days=1)).date().isoformat()
    state = dict(hospitals=hospitals, fleet=fleet, case=None, history=[], audit=[], events=[],
                profiles={"patient":dict(age=28, blood="O+", area="Dharampeth", height=175,
                                         allergies="None listed", contact="Emergency contact")},
                appointments=[dict(id=1, patient="patient", name=DEMO_NAMES[0], hospital=0, doctor=0,
                  date=tomorrow, slot="10:00", token=1, status="Booked", priority="Standard")],
                metrics=[dict(patient="patient",time=time.time()-86400,pulse=76,bp="118/78",weight=70,glucose=93)],
                records=[dict(id=i,patient="patient",name=DEMO_NAMES[0],hospital=0,kind=k,
                              note=n,time=time.time()-86400*(i+1)) for i,(k,n) in enumerate([
                      ("Prescription","Demo prescription • Follow-up consultation"),
                      ("Invoice","₹500 • Consultation paid"),("Insurance","LifeCare • Demo plan"),
                      ("Lab report","Routine screening • Sample report ready")])])
    populate(state)
    return state


def event(s, message, case=None, patient=None):
    entry = dict(time=time.time(), text=message, patient=case['patient'] if case else patient)
    s['events'] = [entry, *s['events'][:49]]
    if case:
        case["timeline"].append(entry)


def stage(s, c, label):
    c["stage"] = label
    event(s, label, c)


def assign(s, c):
    options = [a for a in s["fleet"] if a["online"] and a["verified"]
               and a["id"] not in c["declined"] and (c["level"] != "Critical" or a["kind"]=="ALS")
               and distance(a["pos"],c['pickup']) <= 15]
    if not options:
        c.update(vehicle=None, deadline=0, eta=0)
        stage(s,c,"Dispatching")
        return
    a = min(options,key=lambda item:distance(item['pos'],c['pickup']))
    c.update(vehicle=a['id'], deadline=time.time()+180, pos=a["pos"][:],
             eta=max(60,round(120*distance(a["pos"],c["pickup"]))+60))
    set_leg(c,"fleet",c["vehicle"])
    stage(s,c,"Assigned")
    event(s, a["name"]+" notified", c)


def set_leg(c, group, index):
    route=ROUTES[c["area"]][group][index]
    length=sum(distance(a,b) for a,b in zip(route,route[1:]))
    c.update(leg=route,segment=0,eta=max(30,round(length*100)))


def tick(s):
    c = s["case"]
    if not c:
        return False
    if c["stage"]=="Assigned" and c["deadline"]<=time.time():
        c["declined"].append(c["vehicle"])
        event(s,"Driver timed out",c)
        assign(s,c)
        return True
    if c["stage"] in ("En route","To hospital"):
        if not c.get("leg"):
            return False
        # Move roughly 30 metres per tick along a fixture route.
        budget=.03
        while c["segment"]+1<len(c["leg"]) and budget>0:
            target=c["leg"][c["segment"]+1]
            delta=distance(c["pos"],target)
            if delta<=budget:
                c["pos"]=target
                c["segment"]+=1
                budget-=delta
            else:
                c["pos"]=[x+(y-x)*budget/delta for x,y in zip(c["pos"],target)]
                budget=0
        c["eta"]=max(0,c["eta"]-3)
        if c["segment"]==len(c["leg"])-1:
            c["eta"]=0
        return True
    return False


def change(s, user, role, name, action, d):
    c = s["case"]
    def only(*roles):
        require(role in roles, "This action belongs to another workspace.",403)
    def current():
        require(c and c['id']==d.get('case'), "Case changed. Please refresh.",409)
    if action=="dispatch":
        only("patient")
        require(not c, "Another simulation is active.",409)
        area=field(d,'area')
        require(area in LOCATIONS)
        assessment=triage(d)
        hospital=next((h for h in rank(s,LOCATIONS[area],assessment['specialty'])
                       if h['accepting'] and (h['er'] or h['icu'])),None)
        require(hospital,"No receiving hospital is available.",409)
        c = s['case'] = dict(**assessment, id="EMG-"+str(100000+secrets.randbelow(900000)),
                 patient=user, name=name, symptoms=d['symptoms'], area=area, pickup=LOCATIONS[area],
                 hospital=hospital['id'], match=hospital['score'], timeline=[], declined=[], prep=[],
                 allocation=None, notes=[], pos=LOCATIONS[area], eta=0)
        for label in STAGES[:3]:
            stage(s,c,label)
        assign(s,c)
    elif action in ("cancel","advance","decline","retry"):
        current()
        idx=STAGES.index(c["stage"])
        if action=="cancel":
            only("patient")
            require(c["patient"]==user and idx<=3,"The driver has already accepted.")
            if c["allocation"]:
                h=s["hospitals"][c["hospital"]]
                h["beds"][c["allocation"]["bed"]]="Free"
                select(h["stock"],c["allocation"]["kit"])["qty"]+=1
            stage(s,c,"Cancelled")
        else:
            only("ambulance")
            if action=="retry":
                require(idx==2)
                c["declined"]=[]
                return assign(s,c)
            require(d.get('vehicle')==c['vehicle'] and idx>=3 and d.get("stage")==c["stage"],
                    "This dispatch has changed.",409)
            if action=="decline":
                require(idx==3)
                c["declined"].append(c["vehicle"])
                event(s,"Driver declined",c)
                return assign(s,c)
            if idx==3:
                stage(s,c,"Accepted")
                c["deadline"]=0
                idx+=1
            if idx==5:
                c.update(pos=c["pickup"],eta=0)
            if idx==7:
                set_leg(c,"hospitals",c["hospital"])
            if idx==8:
                c.update(pos=s["hospitals"][c["hospital"]]["pos"],eta=0)
            stage(s,c,STAGES[idx+1])
        if c["stage"] in ("Completed","Cancelled"):
            c.pop("leg",None)
            s["history"].insert(0,c)
            s["case"]=None
    elif action in ("ack","step","override","note"):
        current()
        h=s["hospitals"][c['hospital']]
        if action=="override":
            only("admin")
            value=field(d,'level')
            require(value in LEVELS and value!=c["level"],"Choose a different severity.")
            reason=field(d,"reason")
            s["audit"].insert(0,dict(id=c['id'],time=time.time(), by=name, previous=c['level'],
                                      level=value,reason=reason))
            event(s,f"{name} changed {c['level']} to {value} • {reason}",c)
            c['level']=value
            if c["stage"] in ["Dispatching","Assigned"]:
                assign(s,c)
        elif action=="note":
            only("hospital","ambulance")
            c["notes"].append(name+" • "+field(d,"note",500))
            event(s,"Case note added",c)
        elif action=="ack":
            only("hospital")
            bed=field(d,"bed")
            doctor=select(h["doctors"],d.get("doctor"))
            kit=select(h["stock"],d.get("kit"))
            require(not c["allocation"] and h["beds"].get(bed)=="Free" and doctor["on"] and kit["qty"]>0,
                    "These resources are unavailable.",409)
            h["beds"][bed]="Occupied"
            kit["qty"]-=1
            c.update(allocation=dict(bed=bed, doctor=doctor["name"], kit=kit["id"], kitName=kit["name"]),prep=[STEPS[0]])
            event(s,"Pre-alert acknowledged • "+bed,c)
        else:
            only("hospital")
            step=field(d,"step")
            require(c["allocation"] and step in STEPS)
            require(type(d.get("checked")) is bool)
            if d["checked"] == (step in c["prep"]):
                return
            if not d["checked"]:
                c["prep"].remove(step)
            else:
                c["prep"].append(step)
            event(s,f"ER preparation • {len(c['prep'])}/5",c)
    elif action in ("shift","verify"):
        only("admin") if action=="verify" else only("ambulance","admin")
        a=select(s["fleet"],d.get('id'))
        require(not c or a["id"]!=c["vehicle"],"Vehicle on an active call.")
        key="online" if action=="shift" else "verified"
        a[key]=not a[key]
        if c and c["stage"]=="Dispatching":
            assign(s,c)
    elif action in ("bed","roster","stock","newStock","accepting","doctor","record"):
        only("admin") if action=="accepting" else only("hospital")
        h=select(s["hospitals"],d.get("hospital"))
        if action=="bed":
            k=field(d,"bed")
            require(k in h["beds"])
            require(not(c and c["hospital"]==h["id"] and c["allocation"] and c["allocation"]["bed"]==k),
                    "Reserved for an active case.")
            h["beds"][k]={"Free":"Occupied","Occupied":"Cleaning","Cleaning":"Free"}[h["beds"][k]]
        elif action=="roster":
            doc=select(h["doctors"],d.get("id"))
            doc["on"]=not doc["on"]
        elif action=="doctor":
            h["doctors"].append(dict(id=len(h["doctors"]),name=field(d,"name"),specialty=field(d,"specialty"),
                                     on=True,fee=number(d,"fee",0,100000)))
        elif action=="stock":
            item=select(h["stock"],d.get("id"))
            item["qty"]+=int(number(d,"qty",1,10000))
        elif action=="newStock":
            h["stock"].append(dict(id=len(h["stock"]),name=field(d,"name"),qty=int(number(d,"qty",1,10000))))
        elif action=="accepting":
            h["accepting"]=not h["accepting"]
        else:
            patient=field(d,"patient")
            require(patient in s["profiles"])
            kind=field(d,"kind")
            require(kind in ["Prescription","Lab report","Radiology","Insurance","Invoice","Visit note"])
            s["records"].insert(0,dict(id=len(s["records"]),patient=patient,kind=kind,hospital=h["id"],
                                       note=field(d,"note",500),time=time.time()))
            event(s,kind+" added",patient=patient)
    elif action=="profile":
        only("patient")
        require(d.get("area") in LOCATIONS)
        s["profiles"][user]=dict(area=d["area"],age=number(d,"age",0,125),height=number(d,"height",20,250),
                blood=field(d,"blood",12),allergies=field(d,"allergies"),contact=field(d,"contact"))
    elif action=="metrics":
        only("patient")
        s["metrics"].insert(0,dict(patient=user,time=time.time(),pulse=number(d,"pulse",0,300),
             bp=field(d,"bp",12),weight=number(d,"weight",1,500),glucose=number(d,"glucose",0,1000)))
    elif action in ("book","reschedule","cancelBooking","priority","seen"):
        items=s["appointments"]
        if action!="book":
            ap=select(items,d.get("id"))
            require(ap["status"]=="Booked","Appointment already closed.")
            require(role!="patient" or ap["patient"]==user,"This appointment is private.",403)
        if action in ("book","reschedule"):
            only("patient")
            h=select(s["hospitals"],d.get("hospital"))
            doctor=select(h["doctors"],d.get("doctor"))
            slot=field(d,"slot")
            date=field(d,"date")
            require(slot in ["09:00","10:00","11:00","12:00","14:00","15:00","16:00","17:00"])
            try:
                start=datetime.fromisoformat(date+"T"+slot)
            except ValueError:
                raise HTTPException(400,"Choose a valid date.")
            require(start>datetime.now() and doctor["on"],"Select a future slot and an available doctor.")
            if action=="reschedule":
                ap["status"]="Rescheduled"
            day=[i for i in items if (i["hospital"],i["doctor"],i["date"])==(h["id"],doctor["id"],date)]
            busy=[i for i in day if i["slot"]==slot and i["status"]=="Booked"]
            require(len(busy)<3 and all(i['patient']!=user for i in busy),"Slot full or already booked.",409)
            ap=dict(id=len(items)+1,patient=user,name=name,hospital=h["id"],doctor=doctor["id"],date=date,
                    slot=slot,token=len(day)+1,status="Booked",priority="Standard")
            items.append(ap)
        elif action=="cancelBooking":
            only("patient")
            ap["status"]="Cancelled"
        else:
            only("hospital")
            if action=="seen":
                ap["status"]="Seen"
            else:
                require(d.get("priority") in ("Standard","High","Emergency"))
                ap["priority"]=d["priority"]
        event(s,f"OPD token #{ap['token']} • {ap['status']} • {ap['priority']}",patient=ap["patient"])
    else:
        raise HTTPException(400,"Unknown action")
