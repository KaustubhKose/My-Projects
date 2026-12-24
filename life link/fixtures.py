"""Additive, one-time sample data for the five fictional training sites."""
from datetime import datetime, timedelta
import time


def populate(s):
    if s.get("sampleVersion", 0) >= 2:
        return
    now = time.time()
    today = datetime.now().date()
    names = ["Kiran Joshi", "Ananya Bhat", "Sahil Desai", "Zoya Mirza", "Ishaan Patel",
             "Nisha Shah", "Manav Sethi", "Tara Menon", "Riya Kulkarni", "Aryan Das"]
    for i,h in enumerate(s["hospitals"]):
        for j, (drug,qty) in enumerate([("Sterile gauze",36), ("IV tubing",22),
                                        ("Examination gloves",85),("Dressings",12)]):
            h["stock"].append(dict(id=len(h["stock"]),name=drug,qty=qty+i*2))
        for j,specialty in enumerate(["Internal Medicine","Orthopaedics"]):
            h["doctors"].append(dict(id=len(h["doctors"]),name="Dr. "+names[i*2+j],
                                     specialty=specialty,fee=600+100*j,on=j==0))
        for j,slot in enumerate(["09:00","10:00","11:00","12:00","14:00","15:00"]):
            date=(today+timedelta(days=int(j>3))).isoformat()
            doctor=j%2
            day=[a for a in s["appointments"] if a["date"]==date and a["hospital"]==i and a["doctor"]==doctor]
            if sum(a["slot"]==slot and a["status"]=="Booked" for a in day)>=3:
                continue
            s["appointments"].append(dict(id=len(s["appointments"])+1, patient=f"sample {i}-{j}",
                name=names[(i+j)%len(names)],hospital=i,doctor=doctor,date=date,
                slot=slot,token=len(day)+1,status="Seen" if j==0 else "Booked",
                priority=["Standard","High","Standard","Emergency","High","Standard"][j]))
        for j,kind in enumerate(["Lab report","Radiology","Visit note"]):
            s["records"].append(dict(id=len(s["records"]),patient=f"sample {i}-{j}",
                name=names[(i+j)%len(names)],hospital=i,kind=kind,
                note=["Specimen received • Review pending","Image series filed • Awaiting review",
                      "Outpatient visit completed"][j],time=now-1200*(j+1+i)))
    for j in range(1,8):
        s["metrics"].append(dict(patient="patient",time=now-(j+1)*86400,
             pulse=[79,71,74,81,78,72,75][j-1],bp=f"{118+j%4}/{75+j%5}",
             weight=round(70+j*.1,1),glucose=92+j%4))
    for i in range(10):
        t=now-60*(28+147*i)
        old=["Urgent","Critical","Stable"][i%3]
        level="Urgent" if i==1 else old
        person="patient" if i in (0,5) else f"sample {i%5}-{i%4}"
        name="Aarav Mehta" if person=="patient" else names[(i%5+i%4)%len(names)]
        site=s["hospitals"][i%5]
        unit=s["fleet"][i%3]
        timeline=[dict(time=t+offset,text=message,patient=person) for offset,message in [
            (0,"Requested"),(40,unit["name"]+" assigned"),(85,"En route"),
            (360,"At scene"),(550,"Patient onboard"),(990,"Arrived at "+site["name"]),(1080,"Completed")]]
        case=dict(id=f"TRN-{1804-i}",patient=person,name=name,hospital=i%5,vehicle=i%3,
                  area=site["area"],level=level,original=old,stage="Completed",timeline=timeline,
                  score=[.45,.75,.30][i%3],factors={"Baseline":.30,"Oxygen":[.15,.45,0][i%3]},
                  protocol=["Respiratory alert","Cardiac alert","General alert"][i%3])
        s["history"].append(case)
        s["events"].append(dict(time=t+1080,text=f'{case["id"]} · Handoff at {site["name"]}',patient=person))
        if i==1:
            s["audit"].append(dict(id=case["id"],time=t+300,by="Training supervisor",previous=old,
                                   level=level,reason="Sample assessment review"))
    s["sampleVersion"]=2
