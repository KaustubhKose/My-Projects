import { useState } from "react";
import { Ambulance, Hospital } from "lucide-react";
import { useApp, data, Badge, Submit, Timeline, type Row } from "./shared";
const moves: Record<string, string> = {
  Assigned: "Accept dispatch",
  "En route": "At scene",
  "At scene": "Patient onboard",
  "Patient onboard": "En route to hospital",
  "To hospital": "Arrived at hospital",
  Arrived: "Handoff complete",
};
import { MapView } from "./map";
import { DriverLocation } from "./operations";
export function CasePanel() {
  const { s, act } = useApp(),
    c = s.case!,
    h = s.hospitals.find((x) => x.id === c.hospital)!,
    a = s.fleet.find((x) => x.id === c.vehicle);
  const driver = s.role === "ambulance",
    hospital = s.role === "hospital",
    admin = s.role === "admin";
  const [confirm, set] = useState(false);
  const move = (action: string) =>
    act(action, { vehicle: c.vehicle, stage: c.stage });
  return (
    <>
      <section className="panel">
        <div className="line wrap">
          <div>
            <small>
              {c.id} · {c.name} · {c.area}
            </small>
            <h2>{c.stage}</h2>
          </div>
          <Badge>{c.level}</Badge>
        </div>
        <div className="split">
          <div>
            <MapView />
            {driver && <DriverLocation />}
            <div className="row">
              <Ambulance />
              <div>
                <b>{a ? a.name + " · " + a.kind : "Waiting for a driver"}</b>
                <small>
                  {!c.gps && c.eta
                    ? Math.ceil(c.eta / 60) + " min estimated · "
                    : ""}
                  {c.stage === "Assigned"
                    ? "Awaiting acceptance"
                    : c.gps
                      ? "Location from driver device"
                      : "Simulated route"}
                </small>
              </div>
            </div>
            <div className="row">
              <Hospital />
              <div>
                <b>{h.name}</b>
                <small>
                  {c.match}/99 match ·{" "}
                  {c.allocation?.bed || "Awaiting bed assignment"}
                </small>
              </div>
            </div>
            {driver && (
              <div className="actions">
                {c.stage === "Assigned" && (
                  <button onClick={() => move("decline")}>Decline</button>
                )}
                {a ? (
                  <button className="primary" onClick={() => move("advance")}>
                    {moves[c.stage]}
                  </button>
                ) : (
                  <button onClick={() => move("retry")}>
                    Retry available fleet
                  </button>
                )}
              </div>
            )}
            {s.role === "patient" &&
              ["Assigned", "Dispatching"].includes(c.stage) && (
                <button onClick={() => (confirm ? act("cancel") : set(true))}>
                  {confirm ? "Confirm cancellation" : "Cancel request"}
                </button>
              )}
          </div>
          <div>
            <h3>{c.protocol}</h3>
            <p>
              {c.symptoms} · {c.specialty}
            </p>
            <div className="chips">
              {Object.entries(c.vitals as Record<string, number>).map(
                ([k, v]) => (
                  <span key={k}>
                    {k} {v}
                  </span>
                ),
              )}
            </div>
            <details>
              <summary>Simulation rules · {c.score}</summary>
              <p>
                Original result: {c.original} · {c.wait} min simulated wait
              </p>
              {Object.entries(c.factors as Record<string, number>).map(
                ([key, n]) => (
                  <div className="line" key={key}>
                    {key}
                    <b>+{n}</b>
                  </div>
                ),
              )}
              <small>Score capped at 0.99. Educational only.</small>
            </details>
            {hospital && !c.allocation ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = data(e.currentTarget);
                  act(
                    "ack",
                    { ...v, doctor: +v.doctor, kit: +v.kit },
                    "Pre-alert acknowledged",
                  );
                }}
              >
                <h3>Full pre-alert form</h3>
                <label>
                  Free bed
                  <select name="bed" required>
                    {Object.keys(h.beds)
                      .filter((k) => h.beds[k] === "Free")
                      .map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                  </select>
                </label>
                <label>
                  Attending physician
                  <select name="doctor" required>
                    {h.doctors
                      .filter((i) => i.on)
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Drug kit
                  <select name="kit" required>
                    {h.stock
                      .filter((i) => i.qty)
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name} ({i.qty})
                        </option>
                      ))}
                  </select>
                </label>
                <Submit>Acknowledge pre-alert</Submit>
              </form>
            ) : (
              <>
                <h3>ER preparation · {c.prep.length}/5</h3>
                {c.allocation && (
                  <p>
                    {c.allocation.doctor} · {c.allocation.kitName}
                  </p>
                )}
                {s.steps.map((step) => (
                  <label className="check" key={step}>
                    <input
                      type="checkbox"
                      disabled={!hospital || !c.allocation}
                      checked={c.prep.includes(step)}
                      onChange={(e) =>
                        act("step", { step, checked: e.target.checked })
                      }
                    />
                    {step}
                  </label>
                ))}
              </>
            )}
            {admin && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act("override", data(e.currentTarget), "Override recorded");
                }}
              >
                <h3>Override severity</h3>
                <select name="level" aria-label="Severity">
                  {["Critical", "Urgent", "Stable"]
                    .filter((k) => k !== c.level)
                    .map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                </select>
                <input
                  name="reason"
                  aria-label="Reason"
                  placeholder="Reason for change"
                  required
                />
                <Submit>Record override</Submit>
              </form>
            )}
          </div>
        </div>
        {c.notes.map((n: string, i: number) => (
          <p key={i}>{n}</p>
        ))}
        {(driver || hospital) && (
          <form
            className="line"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              act("note", data(f)).then((ok) => ok && f.reset());
            }}
          >
            <input
              required
              name="note"
              placeholder="Add a case note or updated vitals"
              aria-label="Case note"
            />
            <button>Add note</button>
          </form>
        )}
      </section>
      <section className="panel">
        <h3>Case timeline</h3>
        <Timeline events={[...c.timeline].reverse()} />
      </section>
    </>
  );
}
export function Past({ items }: { items: Row[] }) {
  return (
    <>
      {items.map((c) => (
        <details key={c.id}>
          <summary>
            {c.id} · {c.name} · {c.stage}
          </summary>
          <p>
            {c.area} · {c.protocol} · {c.level}
          </p>
          <Timeline events={c.timeline} />
        </details>
      ))}
    </>
  );
}
