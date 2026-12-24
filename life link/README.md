# LifeLink

LifeLink is a local teaching simulation based on Group 15’s *Life-Link — Intelligent Emergency Care & Hospital OS*, especially chapters 3, 5, 6 and the user manual. It uses fictional hospitals, simulated locations and sample patient records in Nagpur.

**For classroom demonstrations only.** Use fictional inputs. The app cannot contact responders, provide medical advice or assess real emergencies. It makes no calls to SMS, maps, OAuth or AI services.

## Open the project

On the prepared Windows computer, double-click **Start Life Link.cmd**. The launcher opens [LifeLink](http://127.0.0.1:8787/) and reuses a running instance. When starting a fresh instance, leave the terminal open. Stop that instance with Ctrl+C.

## Try an emergency

Use the four portal cards on the home page for one-click demo access. Open the same address in separate fresh tabs before selecting roles, or sign out to switch portals. Each tab uses its own session. The local server shares updates between tabs.

1. In **Patient**, press **Emergency SOS**. Confirm, wait ten seconds or skip the countdown, auto-fill **123456**, and verify. Choose the Critical preset and dispatch.
2. In **Hospital**, choose a bed, physician and kit. Acknowledge the alert and complete the checklist. Watch the patient's tracker update.
3. In **Ambulance**, accept the dispatch within three minutes. Advance to the scene, put the patient onboard and head to the hospital. If every eligible driver timed out, retry the available fleet.
4. In **Super Admin**, inspect the active case and enter a reason to override the simulated severity. See **Model logs** for its audit trail.
5. Return to **Ambulance**, mark arrival and complete handoff. Review **Trip history** or the patient's **Medical history**. A bed stays occupied after handoff until the hospital cycles it through cleaning.

| Portal | Username | Demo password |
| --- | --- | --- |
| Patient | patient | patient123 |
| Hospital | hospital | hospital123 |
| Ambulance | ambulance | ambulance123 |
| Super Admin | admin | admin123 |

Use **Sign in** to create a separate patient account. Hospital staff can manage all five demo sites. The driver desk coordinates the whole demo fleet. Try an appointment, update its OPD priority from the hospital desk, or issue a lab report and view it in the patient's history.

## Implementation and boundaries

- React 19, TypeScript, Vite, Lucide and locally bundled Plus Jakarta Sans. The landing illustration and prompt are documented in [ARTWORK.md](ARTWORK.md).
- FastAPI handles role checks and writes. SQLite stores users and one shared simulation snapshot. An immediate write transaction protects slot capacity, tokens and resource reservations. WebSockets signal clients to refresh their role-specific views. Sessions live in one server process and expire after 12 hours or on restart.
- The simulator runs **one active emergency at a time**. A team's demo account can see shared fictional operational data. Keep it on loopback. The fixed OTP and public demo logins are unsuitable for real identities or records.
- Chapter 3 scoring uses the listed weights, explicit specialty matching and an urgent simulation floor for respiratory and burn scenarios. The six-component hospital ranking uses fictional coordinates and occupancy. ETA, wait forecasts and three-second location updates are synthetic. The map is a schematic. Nani uses local app guidance in English, Hindi and Marathi with a limited keyword guardrail.
- This build uses the thesis's FastAPI and SQLite path. Production integrations, trained clinical models and external emergency services are outside this demo.

## Setup on another computer

Use Python 3.12 and Node.js 22.12+ with npm. In PowerShell from this folder, run

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm ci
npm run build
.\.venv\Scripts\python.exe launch.py
```

The prepared environment also has a local npm executable. To rebuild here, run

```powershell
$env:PATH="$PWD\.venv\Scripts;$env:PATH"
.\.venv\Scripts\npm.exe run build
```

For development, run `.\.venv\Scripts\python.exe server.py` and `npm run dev` in separate terminals. Vite proxies API and WebSocket traffic. The database defaults to `life.sqlite`. Set `LIFELINK_DB` to a fresh file path before starting the server to use a separate demo dataset.

## Verification

Install the packages in `requirements-dev.txt` and have Google Chrome available for the browser test. Both checks use temporary databases.

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe tests\browser.py
```

The browser test exercises the four roles, checks live handoff and history, and checks horizontal layout at desktop and mobile sizes.
