import { useState, useEffect } from "react";
import {
  Activity,
  Ambulance,
  ArrowUpRight,
  LocateFixed,
  Radio,
  Square,
} from "lucide-react";
import { useApp, Stats, dateTime, Dialog, Timeline } from "./shared";
import { MapView } from "./map";
export function DriverLocation() {
  const { s } = useApp(),
    c = s.case!;
  const [share, start] = useState(false),
    [consent, ask] = useState(false),
    [notice, set] = useState("");
  useEffect(() => {
    if (!share) return;
    if (!navigator.geolocation || !window.isSecureContext) {
      set("Location requires localhost or HTTPS and a supported browser.");
      start(false);
      return;
    }
    let alive = true,
      watch: number | undefined,
      last = 0,
      ping: number | undefined;
    const socket = new WebSocket(
      (location.protocol === "https:" ? "wss" : "ws") +
        "://" +
        location.host +
        "/api/track",
    );
    const stop = () => {
      alive = false;
      clearInterval(ping);
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      socket.close();
    };
    const close = () => {
      stop();
      start(false);
    };
    window.addEventListener("pagehide", close);
    socket.onopen = () =>
      socket.send(
        JSON.stringify({
          key: sessionStorage.getItem("ll"),
          case: c.id,
          vehicle: c.vehicle,
        }),
      );
    socket.onclose = (e) => {
      if (alive) {
        set(e.reason || "Sharing stopped. Check your connection.");
        close();
      }
    };
    socket.onmessage = (e) => {
      if (!alive || !JSON.parse(e.data).ready) return;
      ping = window.setInterval(() => {
        if (socket.readyState === 1)
          socket.send(JSON.stringify({ ping: true }));
      }, 15000);
      watch = navigator.geolocation.watchPosition(
        ({ coords, timestamp }) => {
          if (!alive || socket.readyState !== 1 || timestamp <= last) return;
          last = timestamp;
          set("");
          socket.send(
            JSON.stringify({
              lat: coords.latitude,
              lng: coords.longitude,
              accuracy: coords.accuracy,
              timestamp: timestamp / 1000,
            }),
          );
        },
        (e) => {
          if (!alive) return;
          set(
            e.code === 1
              ? "Location permission denied. You can allow it in browser settings."
              : "GPS signal interrupted. Waiting for a new location…",
          );
          if (e.code === 1) close();
        },
        { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 },
      );
    };
    return () => {
      window.removeEventListener("pagehide", close);
      stop();
    };
  }, [share, c.id, c.vehicle]);
  if (c.stage === "Assigned" || c.stage === "Dispatching")
    return <small>Accept the dispatch to enable device tracking.</small>;
  return (
    <div className="shareGPS">
      {share ? (
        <button
          onClick={() => {
            start(false);
            set("Location sharing stopped.");
          }}
        >
          <Square />
          Stop sharing GPS
        </button>
      ) : (
        <button disabled={!!c.gps} onClick={() => ask(true)}>
          <LocateFixed />
          Share device GPS
        </button>
      )}
      {notice && <small role="status">{notice}</small>}
      {consent && (
        <Dialog title="Share this device’s location?" close={() => ask(false)}>
          <p>
            Exact coordinates and accuracy will be visible to the assigned
            patient, hospital, ambulance and administrator sessions on this
            local server. Demo accounts are shared. Only share with people you
            trust.
          </p>
          <p>
            Location is kept in memory for this trip. Leaving the cockpit or
            ending the trip stops sharing. No emergency provider receives it.
          </p>
          <button
            className="primary"
            onClick={() => {
              ask(false);
              set("Waiting for a device fix…");
              start(true);
            }}
          >
            Start sharing
          </button>
        </Dialog>
      )}
    </div>
  );
}
export function Operations() {
  const { s, go } = useApp();
  const admin = s.role === "admin",
    driver = s.role === "ambulance";
  const on = s.fleet.filter((a) => a.online && a.verified);
  const available = s.hospitals.reduce((v, h) => v + h.er, 0);
  const icu = s.hospitals.reduce((v, h) => v + h.icu, 0);
  const done = s.history.filter((h) => h.stage === "Completed");
  const queued = s.appointments.filter((a) => a.status === "Booked");
  return (
    <>
      {!admin && (
        <Stats
          items={
            driver
              ? [
                  ["On shift", on.length, "units"],
                  [
                    "ALS ready",
                    on.filter((a) => a.kind === "ALS").length,
                    "units",
                  ],
                  ["Handoffs", done.length],
                  [
                    "Pending verification",
                    s.fleet.filter((a) => !a.verified).length,
                  ],
                ]
              : [
                  ["Open ER beds", available],
                  ["Open ICU beds", icu],
                  ["OPD queue", queued.length],
                  [
                    "High priority",
                    queued.filter((a) => a.priority !== "Standard").length,
                  ],
                ]
          }
        />
      )}
      <div className="overview">
        <section className="panel">
          <div className="line wrap">
            <h3>{driver ? "Dispatch coverage" : "Network overview"}</h3>
            <small>
              <Radio />
              {driver ? "On standby" : "Nagpur"}
            </small>
          </div>
          <MapView />
        </section>
        <section className="panel">
          <div className="line">
            <h3>{driver ? "Recent trips" : "Activity feed"}</h3>
            <Activity />
          </div>
          {driver ? (
            done.slice(0, 4).map((c) => (
              <div key={c.id} className="operation">
                <span>
                  <Ambulance />
                </span>
                <div>
                  <b>
                    {c.area} · {c.id}
                  </b>
                  <small>{dateTime(c.timeline.at(-1).time)}</small>
                </div>
              </div>
            ))
          ) : (
            <Timeline events={s.events.slice(0, 4)} />
          )}
          <button
            className="link"
            onClick={() =>
              go(
                driver ? "Trip history" : admin ? "Model logs" : "Appointments",
              )
            }
          >
            {driver ? "All trips" : admin ? "View assessments" : "Manage queue"}{" "}
            <ArrowUpRight />
          </button>
        </section>
      </div>
    </>
  );
}

export function Connection() {
  const { s } = useApp();
  const [t, set] = useState(Date.now());
  useEffect(() => {
    const tick = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);
  const online = t / 1000 - s.serverTime < 18;
  return (
    <span className={"connection " + (online ? "" : "lost")}>
      <i />
      {online ? "Connected" : "Reconnecting"}
      <time>
        {new Date(t).toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata" })}{" "}
        IST
      </time>
    </span>
  );
}

export function Readings() {
  const { s, go } = useApp();
  const history = s.metrics.slice(0, 10).reverse();
  if (!history.length) return null;
  return (
    <section className="panel trends">
      <div className="line">
        <h3>Pulse history</h3>
        <button className="link" onClick={() => go("Health profile")}>
          View readings <ArrowUpRight />
        </button>
      </div>
      <div className="strip">
        {history.map((m) => (
          <div key={m.time}>
            <b>{m.pulse}</b>
            <span
              style={{ height: Math.min(92, Math.max(15, (m.pulse - 45) * 2)) }}
            />
            <small>
              {new Date(m.time * 1000).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
              })}
            </small>
          </div>
        ))}
      </div>
    </section>
  );
}
