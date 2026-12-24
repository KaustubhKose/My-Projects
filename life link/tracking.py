"""Session-bound location samples. Never serialize this store to the simulation database."""
import time
from fastapi import WebSocket, WebSocketDisconnect, HTTPException
from engine import require, number, select
import asyncio

# Only an accepted trip can receive samples. Disconnecting discards its entire trace.
streams = {}


def verify(state, identity, details):
    require(identity["role"] == "ambulance", "Driver access required.", 403)
    c=state["case"]
    require(c and c["id"] == details.get("case") and c["vehicle"]==details.get("vehicle")
            and c["stage"] in ("En route","At scene","Patient onboard","To hospital","Arrived"),
            "Accept the assigned dispatch first.", 409)
    a=select(state["fleet"],c["vehicle"])
    require(a["verified"] and a["online"], "Unit is unavailable.", 409)
    return c["id"]


def sample(payload, previous):
    stamp=number(payload,"timestamp",0,10**11)
    require(-5 <= time.time()-stamp < 60, "Location expired.")
    require(not previous or stamp > previous["time"], "Repeated location.")
    lat=number(payload,"lat",-90,90)
    lng=number(payload,"lng",-180,180)
    accuracy=number(payload,"accuracy",0,100000)
    trail=previous["trail"] if previous else []
    pos=[round(lat,6),round(lng,6)]
    return dict(pos=pos,accuracy=round(accuracy),time=stamp,trail=trail[-49:]+[pos])


def overlay(s, sessions):
    c=s["case"]
    if not c:
        return
    active=streams.get(c["id"])
    if active and active["key"] in sessions and sessions[active["key"]]["expiry"]>time.time():
        c["gps"]=active["fix"]


def revoke(key=None, finished=None):
    for ident,entry in list(streams.items()):
        if (key and entry["key"]==key) or ident==finished:
            streams.pop(ident,None)


async def serve(ws:WebSocket, session, current, notify):
    await ws.accept()
    entry=None
    ident=None
    try:
        hello=await asyncio.wait_for(ws.receive_json(),10)
        require(isinstance(hello,dict),"Missing handshake.")
        key=hello.get("key")
        require(isinstance(key,str),"Invalid session.")
        ident=verify(current(),session(key),hello)
        require(ident not in streams,"A device is already sharing this trip.",409)
        entry=streams[ident]={"key":key,"fix":None}
        await ws.send_json({"ready":True})
        while True:
            payload=await asyncio.wait_for(ws.receive_json(),75)
            require(isinstance(payload,dict) and entry is streams.get(ident),"Sharing ended.")
            verify(current(),session(key),hello)
            if payload.get("ping"):
                continue
            entry["fix"]=sample(payload,entry["fix"])
            notify()
            await ws.send_json({"received":True})
    except HTTPException as exc:
        await ws.close(1008,exc.detail)
    except (WebSocketDisconnect,TimeoutError,ValueError):
        pass
    finally:
        if entry and entry is streams.get(ident):
            streams.pop(ident,None)
            notify()
