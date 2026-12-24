# LifeLink

LifeLink combines a public Nagpur hospital directory with a local emergency training system based on Group 15’s *Life-Link — Intelligent Emergency Care & Hospital OS*. The four portals share one case, with opt-in location updates, ER preparation, scheduling, medical records and an operations dashboard.

**The Call 108 link opens a real phone number.** It is for actual emergencies in [Maharashtra](https://nhm.maharashtra.gov.in/). Do not call it during testing. The separate SOS workflow is a training exercise and cannot dispatch real assistance. Keep personal medical data out of this app.

## LifeLink in action

These six screenshots come from a Chrome walkthrough using a temporary database and simulated GPS positions. Select an image to view it at full size.

| Home and portal access | Nagpur hospital directory |
| --- | --- |
| [![LifeLink home page with the four portal choices](screenshots/01-home.png)](screenshots/01-home.png) | [![Map and contact details for public hospitals in Nagpur](screenshots/02-directory.png)](screenshots/02-directory.png) |
| **Super Admin · Network activity** | **Hospital · Bed availability** |
| [![Operations dashboard with ambulance coverage and recent handoffs](screenshots/03-operations.png)](screenshots/03-operations.png) | [![ER and ICU bed availability after the hospital reserves a bed](screenshots/04-beds.png)](screenshots/04-beds.png) |
| **Ambulance · Dispatch request** | **Patient · Trip tracking** |
| [![Driver reviewing the assigned pickup and hospital preparation checklist](screenshots/05-dispatch.png)](screenshots/05-dispatch.png) | [![Patient tracking the driver position during a training trip](screenshots/06-tracking.png)](screenshots/06-tracking.png) |

## Public directory

**Find hospitals** searches six facilities listed by [District Nagpur](https://nagpur.gov.in/public-utility-category/hospitals/). Select a marker or name to focus on a facility. **Use my location** sorts by straight-line distance in your browser. A phone link opens the dialer. Directions open Google Maps with the facility coordinates. No hospital reports live capacity through this directory.

See [data sources and map licensing](SOURCES.md). The app serves its own map of central Nagpur. Map coverage is limited and the training routes are unsuitable for navigation.

## Open the project

On the prepared Windows computer, double-click **Start Life Link.cmd**. The launcher opens [LifeLink](http://127.0.0.1:8787/) and reuses a running instance. When starting a fresh instance, leave the terminal open. Stop that instance with Ctrl+C.

## Run a training exercise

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

## Share and monitor a driver position

After **Accept dispatch**, select **Share device GPS**, review the consent dialog and grant browser permission. Keep the driver cockpit open. The assigned patient's tracker and the hospital, driver and administrator workspaces show the timestamp, accuracy and trace. The browser supplies the device position, which may be approximate. Positions older than 30 seconds are marked stale. Outside central Nagpur the app displays the coordinates without a map marker.

**Stop sharing GPS** clears the shared trace and returns the tracker to the labeled training route. Changing pages, disconnecting the tracking socket, signing out or completing the handoff also ends sharing. The server retains at most 50 recent fixes in memory per active stream. The SQLite case history excludes GPS data.

Only share a location with trusted users. Demonstration roles have publicly documented credentials. The app runs on this computer at the loopback address. It has no production fleet connection, SMS gateway or authorized provider data feed. Do not expose the demo server to the public internet.

## Implementation and boundaries

- React 19, TypeScript, Vite, Leaflet, Lucide and locally bundled Plus Jakarta Sans. The image prompts are documented in [ARTWORK.md](ARTWORK.md).
- FastAPI handles role checks and writes. SQLite stores users and one shared simulation snapshot. An immediate write transaction protects slot capacity, tokens and resource reservations. WebSockets signal clients to refresh their role-specific views. Sessions live in one server process and expire after 12 hours or on restart.
- The simulator runs **one active emergency at a time**. A team's demo account can see shared fictional operational data. Keep it on loopback. The fixed OTP and public demo logins are unsuitable for real identities or records.
- Chapter 3 scoring uses the listed weights, explicit specialty matching and an urgent simulation floor for respiratory and burn scenarios. Ranking, wait forecasts, bed counts, simulated ambulance movements, and patient histories are training data. The server advances practice routes every three seconds when a device is not sharing. Nani offers local app guidance in English, Hindi and Marathi.
- On first startup the database gains sample rosters, OPD tokens, lab reports, stock, history and audit logs. An existing database gets these additions once. New personal accounts do not inherit the demo patient's records.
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

The browser test exercises the directory, handoff, live GPS transmission with emulated locations, stop sharing, case history, and layout at desktop and mobile widths. It never calls an emergency number.

To refresh the gallery after a production build, run `.\.venv\Scripts\python.exe tests\browser.py --screenshots`. This replaces the six PNGs in `screenshots/`.
