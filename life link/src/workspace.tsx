import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Siren,
  Hospital,
  CalendarDays,
  Pill,
  FolderHeart,
  UserRound,
  Bed,
  Stethoscope,
  FlaskConical,
  ChartColumn,
  Ambulance,
  History,
  Users,
  MapPinned,
  Activity,
  LogOut,
  Volume2,
  VolumeX,
  Bell,
  Menu,
  X,
  ArrowLeftRight,
  Radio,
} from "lucide-react";
import {
  Logo,
  Demo,
  portals,
  Submit,
  Badge,
  Dialog,
  Timeline,
  Empty,
  Stats,
  type Facility,
  type Row,
  useApp,
  data,
  dateTime,
} from "./shared";
import { MapView } from "./map";
import { Operations, Connection } from "./operations";
import { CasePanel, Past } from "./case";
import { Patient, Directory, Appointments } from "./patient";
const pages: Record<string, Record<string, typeof Hospital>> = {
  patient: {
    Dashboard: LayoutDashboard,
    "Emergency SOS": Siren,
    "Nearby hospitals": Hospital,
    Appointments: CalendarDays,
    "E-hospital": Pill,
    "Medical history": FolderHeart,
    "Health profile": UserRound,
  },
  hospital: {
    "ER overview": LayoutDashboard,
    Beds: Bed,
    "Doctor roster": Stethoscope,
    Pharmacy: Pill,
    "Labs & records": FlaskConical,
    Appointments: CalendarDays,
    Analytics: ChartColumn,
    Fleet: Ambulance,
  },
  ambulance: { "Driver cockpit": Ambulance, "Trip history": History },
  admin: {
    "Live operations": Radio,
    Users,
    "Hospital network": Hospital,
    Fleet: Ambulance,
    "Model logs": Activity,
    Heatmaps: MapPinned,
  },
};
function Forecast({ h }: { h: Facility }) {
  const now = new Date().getHours();
  return (
    <section className="panel">
      <h3>{h.name}</h3>
      <p>Six-hour wait forecast · minutes at current load</p>
      <div className="forecast">
        {h.forecast.map((v, i) => (
          <div key={i}>
            <b>{v}</b>
            <div
              style={{
                height: Math.max(15, (120 * v) / Math.max(...h.forecast)),
              }}
            />
            <small>{(now + i + 1) % 24}:00</small>
          </div>
        ))}
      </div>
    </section>
  );
}
function Fleet() {
  const { s, act } = useApp();
  return (
    <section className="panel">
      <h3>Ambulance fleet</h3>
      {s.fleet.map((a) => (
        <div className="row wrap" key={a.id}>
          <Ambulance />
          <div className="grow">
            <b>
              {a.name} · {a.kind}
            </b>
            <small>
              {a.verified ? "Verified" : "Verification pending"} ·{" "}
              {s.case?.vehicle === a.id
                ? "Assigned"
                : a.online
                  ? "Online"
                  : "Off shift"}
            </small>
          </div>
          {s.role === "admin" && (
            <button onClick={() => act("verify", { id: a.id })}>
              {a.verified ? "Suspend" : "Verify"}
            </button>
          )}
          {s.role !== "hospital" && (
            <button
              disabled={!a.verified}
              onClick={() => act("shift", { id: a.id })}
            >
              {a.online ? "Go offline" : "Go online"}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
function HospitalView({ page }: { page: string }) {
  const { s, act } = useApp();
  const [id, set] = useState(s.case?.hospital ?? 0);
  const h = s.hospitals.find((i) => i.id === id)!;
  const send = (action: string, v: Row = {}) =>
    act(action, { hospital: h.id, ...v });
  function submit(action: string) {
    return (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = e.currentTarget;
      send(action, data(f)).then((ok) => ok && f.reset());
    };
  }
  if (page === "Fleet")
    return (
      <>
        <section className="panel">
          <MapView />
        </section>
        <Fleet />
      </>
    );
  if (page === "ER overview")
    return (
      <>
        {s.case ? <CasePanel /> : <Operations />}
        <div className="grid two">
          {s.hospitals.map((i) => (
            <section className="panel" key={i.id}>
              <h3>{i.name}</h3>
              <p>
                {i.er} ER free · {i.icu} ICU free · {i.load}% occupied
              </p>
              <progress max="100" value={i.load} />
            </section>
          ))}
        </div>
      </>
    );
  return (
    <>
      <label>
        Managing hospital
        <select value={id} onChange={(e) => set(+e.target.value)}>
          {s.hospitals.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </label>
      {page === "Beds" && (
        <section className="panel">
          <h3>Bed availability</h3>
          <p>Select a bed to cycle through free, occupied and cleaning.</p>
          <div className="beds">
            {Object.entries(h.beds).map(([k, v]) => (
              <button
                className={v}
                key={k}
                onClick={() => send("bed", { bed: k })}
              >
                <Bed />
                {k}
                <small>{v}</small>
              </button>
            ))}
          </div>
        </section>
      )}
      {page === "Doctor roster" && (
        <section className="panel">
          <h3>Medical team</h3>
          {h.doctors.map((d) => (
            <div className="row wrap" key={d.id}>
              <Stethoscope />
              <div className="grow">
                <b>{d.name}</b>
                <small>
                  {d.specialty} · ₹{d.fee}
                </small>
              </div>
              <button onClick={() => send("roster", { id: d.id })}>
                {d.on ? "On duty" : "Off duty"}
              </button>
            </div>
          ))}
          <form onSubmit={submit("doctor")}>
            <h3>Add a doctor</h3>
            <input
              required
              aria-label="Doctor name"
              name="name"
              placeholder="Doctor name"
            />
            <input
              required
              aria-label="Specialty"
              name="specialty"
              placeholder="Specialty"
            />
            <input
              required
              aria-label="Consultation fee"
              name="fee"
              type="number"
              placeholder="Fee (₹)"
            />
            <Submit>Add doctor</Submit>
          </form>
        </section>
      )}
      {page === "Pharmacy" && (
        <section className="panel">
          <h3>Medicine inventory</h3>
          {h.stock.map((m) => (
            <div className="row wrap" key={m.id}>
              <Pill />
              <div className="grow">
                <b>{m.name}</b>
                <small>
                  {m.qty} available {m.qty < 5 ? "· Low stock" : ""}
                </small>
              </div>
              <button onClick={() => send("stock", { id: m.id, qty: 5 })}>
                Restock +5
              </button>
            </div>
          ))}
          <form onSubmit={submit("newStock")}>
            <input
              name="name"
              placeholder="Medicine or kit name"
              aria-label="Item name"
              required
            />
            <input
              name="qty"
              type="number"
              placeholder="Quantity"
              aria-label="Quantity"
              min="1"
              required
            />
            <Submit>Add stock</Submit>
          </form>
        </section>
      )}
      {page === "Labs & records" && (
        <section className="panel">
          <h3>Issue a patient document</h3>
          <form onSubmit={submit("record")}>
            <label>
              Patient
              <select name="patient">
                {s.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.id}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Document
              <select name="kind">
                {[
                  "Lab report",
                  "Radiology",
                  "Visit note",
                  "Prescription",
                  "Insurance",
                  "Invoice",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <textarea
              required
              name="note"
              aria-label="Details"
              placeholder="Fictional report or billing details"
            />
            <Submit>Save to patient record</Submit>
          </form>
          {s.records
            .filter((r) => r.hospital === h.id)
            .map((r) => (
              <article key={r.id}>
                <b>
                  {r.name || r.patient} · {r.kind}
                </b>
                <p>{r.note}</p>
              </article>
            ))}
        </section>
      )}
      {page === "Appointments" && <Appointments desk hospitalId={id} />}
      {page === "Analytics" && (
        <>
          <Stats
            items={[
              ["ER free", h.er],
              ["ICU free", h.icu],
              ["Occupancy", h.load, "%"],
              ["Wait", h.minutes, "min"],
            ]}
          />
          <Forecast h={h} />
        </>
      )}
    </>
  );
}
function Admin({ page }: { page: string }) {
  const { s, act } = useApp();
  if (page === "Users")
    return (
      <section className="panel">
        {s.users.map((u) => (
          <div className="row wrap" key={u.id}>
            <UserRound />
            <div className="grow">
              <b>{u.name}</b>
              <small>
                {u.id} · {u.role}
              </small>
            </div>
            {portals.some((p) => p.role === u.id) ? (
              <Badge>Demo</Badge>
            ) : (
              <button onClick={() => act("user", { id: u.id })}>
                {u.enabled ? "Disable" : "Enable"}
              </button>
            )}
          </div>
        ))}
      </section>
    );
  if (page === "Hospital network") return <Directory />;
  if (page === "Fleet")
    return (
      <>
        <section className="panel">
          <MapView />
        </section>
        <Fleet />
      </>
    );
  if (page === "Heatmaps")
    return (
      <section className="panel">
        <h3>Bed occupancy by area</h3>
        <MapView heat />
        <p>
          Green indicates lower occupancy. Warmer colors indicate higher
          occupancy.
        </p>
        {s.hospitals.map((h) => (
          <div className="row" key={h.id}>
            <b className="grow">{h.name}</b>
            {h.load}%
          </div>
        ))}
      </section>
    );
  if (page === "Model logs")
    return (
      <>
        <section className="panel">
          <h3>Rule-based assessments</h3>
          {[...(s.case ? [s.case] : []), ...s.history].map((c) => (
            <article key={c.id}>
              <b>
                {c.id} · {c.original} · {c.score}
              </b>
              <p>
                {c.protocol} ·{" "}
                {Object.entries(c.factors)
                  .map(([k, v]) => k + " +" + v)
                  .join(" · ")}
              </p>
            </article>
          ))}
          {!s.case && !s.history.length && <Empty>No assessments</Empty>}
        </section>
        <section className="panel">
          <h3>Override audit</h3>
          {s.audit.map((a, i) => (
            <article key={i}>
              <b>
                {a.id} · {a.previous} → {a.level}
              </b>
              <p>{a.reason}</p>
              <small>
                {a.by} · {dateTime(a.time)}
              </small>
            </article>
          ))}
          {!s.audit.length && <Empty>No overrides</Empty>}
        </section>
      </>
    );
  return (
    <>
      <Stats
        items={[
          ["Active SOS", s.case ? 1 : 0],
          ["Receiving", s.hospitals.filter((h) => h.accepting).length, "sites"],
          [
            "On shift",
            s.fleet.filter((a) => a.online && a.verified).length,
            "units",
          ],
          ["Cases closed", s.history.length],
        ]}
      />
      {s.case ? <CasePanel /> : <Operations />}
      <div className="grid two">
        {s.hospitals.map((h) => (
          <Forecast key={h.id} h={h} />
        ))}
      </div>
    </>
  );
}
export default function Workspace({
  page,
  logout,
}: {
  page: string;
  logout: () => void;
}) {
  const { s, go } = useApp(),
    role = s.role;
  const tabs = pages[role],
    current = page || Object.keys(tabs)[0];
  const [menu, open] = useState(false),
    [bell, show] = useState(false),
    [sound, mute] = useState(false),
    [read, mark] = useState(0);
  const tone = useRef<AudioContext | null>(null),
    last = useRef(s.events[0]?.time);
  const unread = s.events.filter((e) => e.time > read).length;
  useEffect(() => {
    const t = s.events[0]?.time,
      ctx = tone.current;
    if (sound && ctx && t && last.current !== t) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      g.gain.value = 0.045;
      o.frequency.value = 620;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.22);
    }
    last.current = t;
  }, [s.events, sound]);
  function nav(k: string) {
    go(k);
    open(false);
    window.scrollTo(0, 0);
  }
  return (
    <div className="workspace">
      <aside className={menu ? "open" : ""}>
        <div className="line">
          <Logo />
          <button
            className="hamburger icon"
            aria-label="Close menu"
            onClick={() => open(false)}
          >
            <X />
          </button>
        </div>
        <small>{portals.find((p) => p.role === role)?.title} portal</small>
        {Object.entries(tabs).map(([title, Icon]) => (
          <button
            key={title}
            className={current === title ? "selected" : ""}
            onClick={() => nav(title)}
          >
            <Icon />
            {title}
          </button>
        ))}
        <button className="logout" onClick={logout}>
          <LogOut />
          Sign out
        </button>
      </aside>
      <main>
        <header className="line">
          <button
            className="hamburger icon"
            aria-label="Open menu"
            onClick={() => open(true)}
          >
            <Menu />
          </button>
          <div className="workspaceStatus">
            <Connection />
            <Demo />
          </div>
          <div className="actions">
            <button
              className="icon"
              aria-label="Toggle alert sound"
              onClick={() => {
                if (!tone.current) tone.current = new AudioContext();
                mute(!sound);
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className="icon"
              aria-label="Notifications"
              onClick={() => {
                show(true);
                mark(s.events[0]?.time || 0);
              }}
            >
              <Bell />
              {!!unread && <sup>{unread}</sup>}
            </button>
            <b className="avatar">{s.name[0]}</b>
            <button
              className="icon"
              aria-label="Switch portal"
              title="Sign out & switch portal"
              onClick={logout}
            >
              <ArrowLeftRight />
            </button>
          </div>
        </header>
        {s.case && (
          <button
            className="activeCase"
            onClick={() => nav(role === "patient" ? "Emergency SOS" : "")}
          >
            <Siren />
            Active {s.case.level} SOS · {s.case.id} · {s.case.stage}
          </button>
        )}
        <div className="content">
          <div>
            <small>{s.name} · Nagpur</small>
            <h1>{current}</h1>
          </div>
          {role === "patient" ? (
            <Patient page={current} />
          ) : role === "hospital" ? (
            <HospitalView page={current} />
          ) : role === "admin" ? (
            <Admin page={current} />
          ) : current === "Trip history" ? (
            <section className="panel">
              {s.history.length ? (
                <Past items={s.history} />
              ) : (
                <Empty>No trips yet</Empty>
              )}
            </section>
          ) : (
            <>
              {s.case ? <CasePanel /> : <Operations />}
              <Fleet />
            </>
          )}
        </div>
      </main>
      {bell && (
        <Dialog title="Notifications" close={() => show(false)}>
          {s.events.length ? (
            <Timeline events={s.events} />
          ) : (
            <Empty>No notifications yet</Empty>
          )}
        </Dialog>
      )}
    </div>
  );
}
