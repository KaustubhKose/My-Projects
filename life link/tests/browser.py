"""End-to-end check against a temporary database and local headless Chrome."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
os.chdir(root)

def run(base, browser):
    errors = []
    gallery = root / "screenshots" if "--screenshots" in sys.argv else None
    def capture(p, name, section, *, element_only=False):
        """Capture the running training app using only the temporary dataset."""
        if not gallery:
            return
        gallery.mkdir(exist_ok=True)
        target = p.locator(section).first
        target.wait_for()
        p.evaluate("document.fonts.ready")
        p.evaluate("Promise.all([...document.images].map(img => img.decode()))")
        p.mouse.move(1,1)
        p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        expect(p.locator('.toast')).to_have_count(0)
        options = dict(path=gallery / f"{name}.png", animations="disabled")
        viewport = p.viewport_size
        if element_only:
            box = target.bounding_box()
            clip = dict(x=0, y=box["y"], width=viewport["width"], height=box["height"])
            p.screenshot(**options, full_page=True, clip=clip)
            return
        height = target.evaluate("el => Math.ceil(el.getBoundingClientRect().bottom) + 24")
        p.set_viewport_size(dict(width=viewport["width"], height=height))
        p.screenshot(**options)
        p.set_viewport_size(viewport)
    def tab(width=1366, height=850):
        p=browser.new_page(viewport=dict(width=width,height=height))
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.set_default_timeout(5000)
        p.goto(base)
        p.wait_for_selector('.hero')
        p.evaluate('document.fonts.ready')
        return p
    def click(p, name):
        p.get_by_role('button', name=name, exact=True).click()
    def enter(p, role):
        p.locator('.portal.'+role).click()
        p.locator('.workspace').wait_for()
    def check(p):
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), p.url
    def snap(p,name):
        p.screenshot(path='.venv/'+name+'.png')
        check(p)
    patient=tab()
    snap(patient,'desktop')
    capture(patient,'01-home','.demoNote')
    phone=tab(390,844)
    snap(phone,'mobile')
    enter(phone,'patient')
    snap(phone,'dashboard')
    click(phone,'Emergency SOS')
    click(phone,'Confirm emergency SOS')
    click(phone,'Cancel SOS')
    click(phone,'Appointments')
    click(phone,'Book & get token')
    phone.get_by_text('Appointment confirmed').wait_for()
    check(phone)
    phone.close()
    hospital=tab()
    driver=tab()
    admin=tab()
    enter(hospital,'hospital')
    enter(driver,'ambulance')
    enter(admin,'admin')
    hospital.locator('.street').wait_for()
    snap(hospital,'hospital')
    snap(driver,'driver')
    snap(admin,'admin')
    capture(admin,'03-operations','.overview')
    patient.locator('#hospitals input').fill('daga')
    expect(patient.locator('.siteList article')).to_have_count(1)
    patient.locator('#hospitals input').fill('')
    expect(patient.locator('.siteList article')).to_have_count(6)
    patient.locator('#hospitals input').blur()
    capture(patient,'02-directory','#hospitals',element_only=True)
    patient.locator('#hospitals').scroll_into_view_if_needed()
    snap(patient,'directory')
    click(patient,'Start SOS drill')
    click(patient,'Confirm emergency SOS')
    click(patient,'Skip to OTP')
    click(patient,'Auto-fill 123456')
    click(patient,'Verify & continue')
    click(patient,'Critical')
    click(patient,'Dispatch ambulance & pre-alert hospital')
    click(hospital,'Acknowledge pre-alert')
    for label in ['Doctor notified','Medicines prepared','Blood prepared','Room ready']:
        hospital.get_by_label(label).click()
        expect(hospital.get_by_label(label)).to_be_checked()
    patient.get_by_text('ER preparation · 5/5').wait_for()
    # The route must span the map, even when the app styles small SVG icons.
    route = driver.locator('.leaflet-overlay-pane svg')
    route.wait_for()
    assert route.bounding_box()["width"] >= driver.locator('.streetView').bounding_box()["width"]
    snap(patient,'tracker')
    if gallery:
        click(hospital,'Beds')
        capture(hospital,'04-beds','.content .panel')
        click(hospital,'ER overview')
        driver.get_by_text('ER preparation · 5/5').wait_for()
        capture(driver,'05-dispatch','.content .panel')
    admin.get_by_label("Severity").select_option("Urgent")
    admin.get_by_label("Reason").fill("Demo override")
    click(admin,'Record override')
    click(admin,'Model logs')
    admin.get_by_text('Demo override',exact=False).wait_for()
    click(driver,'Accept dispatch')
    driver.context.grant_permissions(['geolocation'])
    driver.context.set_geolocation({'latitude':21.151,'longitude':79.07,'accuracy':10})
    click(driver,'Share device GPS')
    click(driver,'Start sharing')
    patient.get_by_text('21.15100, 79.07000',exact=False).wait_for()
    driver.context.set_geolocation({'latitude':21.152,'longitude':79.072,'accuracy':12})
    hospital.get_by_text('21.15200, 79.07200',exact=False).wait_for()
    patient.get_by_text('21.15200, 79.07200',exact=False).wait_for()
    capture(patient,'06-tracking','.content .panel')
    snap(patient,'device')
    click(driver,'Stop sharing GPS')
    expect(patient.locator('.fix')).to_have_count(0)
    for button in ['At scene','Patient onboard','En route to hospital','Arrived at hospital','Handoff complete']:
        click(driver,button)
    click(driver,'Trip history')
    driver.locator('summary',has_text='EMG-').filter(has_text='Completed').wait_for()
    click(patient,'Medical history')
    patient.locator('summary',has_text='EMG-').filter(has_text='Completed').wait_for()
    for p in [patient,hospital,driver,admin]:
        for btn in p.locator('aside > button:not(.logout)').all():
            btn.click()
            check(p)
            p.set_viewport_size({"width":390,"height":844})
            check(p)
            p.set_viewport_size({"width":1366,"height":850})
    assert not errors,errors
    print('Browser flow passed')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp, socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
        sock.close()
        base=f'http://127.0.0.1:{port}'
        proc=subprocess.Popen([sys.executable,'-m','uvicorn','server:app','--port',str(port),'--log-level','warning'],
              env={**os.environ,'LIFELINK_DB':str(Path(tmp)/'test.sqlite')})
        try:
            for _ in range(50):
                try:
                    with urlopen(base,timeout=.5):
                        break
                except OSError:
                    time.sleep(.1)
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel='chrome',headless=True)
                run(base,browser)
                browser.close()
        finally:
            proc.terminate()
            proc.wait()
