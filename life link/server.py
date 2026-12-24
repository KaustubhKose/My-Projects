"""Local, single-process teaching server. Run from this directory."""
import asyncio
from contextlib import asynccontextmanager, closing
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
import sqlite3
import time
import tracking
from fixtures import populate

from fastapi import FastAPI, Header, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from engine import (initial, change, tick, rank, require, field, LOCATIONS, ROLES, STEPS, DEMO_NAMES)

ROOT = Path(__file__).resolve().parent
DB = os.getenv("LIFELINK_DB", str(ROOT / "life.sqlite"))
sessions = {}
listeners = set()


def digest(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=16384, r=8, p=1)


def create_user(db, user, name, password, role):
    salt = secrets.token_bytes(16)
    db.execute("INSERT INTO users VALUES(?,?,?,?,?,1)", (user, name, role, salt, digest(password,salt)))


def initialize():
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name, role, salt, hash, enabled)")
        db.execute("CREATE TABLE IF NOT EXISTS simulation (id INTEGER PRIMARY KEY, data TEXT)")
        if not db.execute("SELECT 1 FROM simulation").fetchone():
            db.execute("INSERT INTO simulation VALUES (1,?)", (json.dumps(initial()),))
            for role, name in zip(ROLES, DEMO_NAMES):
                create_user(db,role,name,role+"123",role)
        else:
            s=read(db)
            if s.get("sampleVersion",0)<2:
                populate(s)
                save(db,s)


def read(db):
    return json.loads(db.execute("SELECT data FROM simulation WHERE id=1").fetchone()[0])


def save(db,s):
    db.execute("UPDATE simulation SET data=? WHERE id=1", (json.dumps(s),))


def notify():
    for listener in listeners:
        listener.set()


async def clock():
    while True:
        await asyncio.sleep(3)
        with closing(sqlite3.connect(DB)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            state = read(db)
            if state["case"] and state["case"]["id"] in tracking.streams:
                continue
            if tick(state):
                save(db,state)
                notify()


@asynccontextmanager
async def lifespan(app):
    initialize()
    task = asyncio.create_task(clock())
    yield
    task.cancel()


app = FastAPI(title="LifeLink", lifespan=lifespan)


def session(token):
    result = sessions.get(token)
    require(result and result["expiry"]>time.time(), "Sign in again to continue.",401)
    return result


@app.get("/api/health")
async def health():
    return {"status":"online"}


@app.post("/api/login")
def login(data:dict):
    user=field(data,"user",120).lower().removesuffix("@lifelink.demo")
    password=field(data,"password",128)
    with closing(sqlite3.connect(DB)) as db, db:
        if data.get('register'):
            db.execute("BEGIN IMMEDIATE")
            require(len(password)>=8 and len(user)>=3 and " " not in user,"Use a valid username and at least 8 password characters.")
            require(not db.execute("SELECT id FROM users WHERE id=?",(user,)).fetchone(),"Username taken.",409)
            create_user(db,user,field(data,'name',70),password,"patient")
            s=read(db)
            s["profiles"][user]=dict(age=25,area="Dharampeth",height=170,blood="Unknown",
                                     allergies="None listed",contact="None listed")
            save(db,s)
        item=db.execute("SELECT name,role,salt,hash,enabled FROM users WHERE id=?",(user,)).fetchone()
        require(item and item[4] and hmac.compare_digest(item[3],digest(password,item[2])),
                "Invalid sign-in or disabled account.",401)
    token=secrets.token_urlsafe(32)
    sessions[token]=dict(user=user,role=item[1],name=item[0],expiry=time.time()+43200)
    return dict(token=token,role=item[1])


@app.post("/api/logout")
async def logout(authorization:str=Header("")):
    sessions.pop(authorization,None)
    tracking.revoke(key=authorization)
    notify()
    return {"ok":True}


@app.get("/api/state")
async def snapshot(authorization:str=Header("")):
    auth=session(authorization)
    role,user=auth['role'],auth['user']
    with closing(sqlite3.connect(DB)) as db:
        s=read(db)
        users=[dict(id=i,name=n,role=r,enabled=bool(e)) for i,n,r,e in
               db.execute("SELECT id,name,role,enabled FROM users")]
    profile=s.pop("profiles").get(user)
    if role=="patient":
        for key in ("appointments","metrics","history","records","events"):
            s[key]=[item for item in s[key] if item['patient']==user]
        if s['case'] and s['case']['patient']!=user:
            s["case"]=None
    if role!="patient":
        s["metrics"]=[]
    if role!="admin":
        s['audit']=[]
    if role in ("ambulance","admin"):
        s['appointments']=[]
        s['records']=[]
    tracking.overlay(s,sessions)
    c=s['case']
    point=c["pickup"] if c else LOCATIONS[profile["area"] if profile else "Dharampeth"]
    s["hospitals"]=rank(s,point,c["specialty"] if c else "Emergency Medicine")
    if role=="admin":
        s['users']=users
    elif role=="hospital":
        s['users']=[i for i in users if i["role"]=="patient"]
    else:
        s['users']=[]
    return dict(**s, user=user,role=role,name=auth['name'],profile=profile,areas=LOCATIONS,
                steps=STEPS,serverTime=time.time())


@app.post("/api/action/{action}")
async def update(action:str,data:dict,authorization:str=Header("")):
    auth=session(authorization)
    user,role=auth['user'],auth['role']
    if action=='otp':
        require(role=="patient" and data.get('otp')=="123456","Use the six-digit demo code.")
        auth['verified']=time.time()+600
        return {"ok":True}
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        s=read(db)
        if action=="user":
            target=field(data,"id")
            require(role=="admin" and target not in ROLES,"Demo accounts are always enabled.",403)
            db.execute("UPDATE users SET enabled=1-enabled WHERE id=?",(target,))
            for token,a in list(sessions.items()):
                if a["user"]==target:
                    sessions.pop(token,None)
        else:
            if action=="dispatch":
                require(auth.get("verified",0)>time.time(),"Verify the demo code first.",403)
            old=s["case"]
            change(s,user,role,auth['name'],action,data)
            if old and not s["case"]:
                tracking.revoke(finished=old["id"])
            save(db,s)
            if action=="dispatch":
                auth.pop('verified',None)
    notify()
    return {"ok":True}


def current():
    with closing(sqlite3.connect(DB)) as db:
        return read(db)


@app.websocket("/api/track")
async def location(ws:WebSocket):
    await tracking.serve(ws,session,current,notify)


@app.websocket("/api/ws")
async def stream(ws:WebSocket):
    await ws.accept()
    listener=asyncio.Event()
    try:
        key=await asyncio.wait_for(ws.receive_text(),10)
        listeners.add(listener)
        while key in sessions:
            await ws.send_text("refresh")
            listener.clear()
            try:
                await asyncio.wait_for(listener.wait(),10)
            except asyncio.TimeoutError:
                pass
    except (TimeoutError,WebSocketDisconnect):
        pass
    finally:
        listeners.discard(listener)


@app.get("/")
@app.get("/user")
@app.get("/hospital")
@app.get("/ambulance")
@app.get("/admin")
def frontend():
    return FileResponse(ROOT/"dist"/"index.html")


if (ROOT/"dist").exists():
    app.mount("/", StaticFiles(directory=ROOT/"dist"))

if __name__=="__main__":
    import uvicorn
    uvicorn.run(app,host="127.0.0.1",port=8787)
