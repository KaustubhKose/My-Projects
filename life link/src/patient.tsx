import { useState } from "react";
import {
  Siren,
  CalendarDays,
  MapPin,
  Hospital,
  MessageCircleHeart,
} from "lucide-react";
import {
  useApp,
  Stats,
  Next,
  Submit,
  Badge,
  Empty,
  dateTime,
  day,
  tomorrow,
  localDate,
  data,
  type Row,
} from "./shared";
import { PublicDirectory } from "./map";
import { Readings } from "./operations";
import { CasePanel, Past } from "./case";
export function Directory({ book }: { book?: (id: number) => void }) {
  const { s, act } = useApp();
  const [query, search] = useState("");
  const [directory, view] = useState(!!book);
  const filtered = s.hospitals.filter((h) =>
    (h.name + h.area + h.doctors.map((d) => d.specialty).join())
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="tabs">
        <button aria-pressed={directory} onClick={() => view(true)}>
          Public directory
        </button>
        <button aria-pressed={!directory} onClick={() => view(false)}>
          Training sites
        </button>
      </div>
      {directory ? (
        <PublicDirectory />
      ) : (
        <>
          <small>Fictional sites for local bookings and ER simulations</small>
          <input
            aria-label="Search hospitals"
            placeholder="Search hospitals, areas or specialties"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {!filtered.length && <Empty>No matching hospital</Empty>}
          <div className="grid two">
            {filtered.map((h) => (
              <section className="panel" key={h.id}>
                <div className="line">
                  <span className="tile">
                    <Hospital />
                  </span>
                  <Badge>{h.score + " / 99 match"}</Badge>
                </div>
                <h3>{h.name}</h3>
                <p>
                  {h.area} · {h.km} km · {h.minutes} min wait
                </p>
                <div className="chips">
                  <span>{h.er} ER free</span>
                  <span>{h.icu} ICU free</span>
                  <span>{h.accepting ? "Receiving" : "ER paused"}</span>
                </div>
                <p>
                  {h.doctors
                    .filter((d) => d.on)
                    .map((d) => d.specialty)
                    .join(" · ")}
                </p>
                <details>
                  <summary>Smart score breakdown</summary>
                  {Object.entries(h.parts).map(([k, v]) => (
                    <div className="line" key={k}>
                      {k}
                      <b>{v}</b>
                    </div>
                  ))}
                  <small>Adjusted to a range of 45–99</small>
                </details>
                {book ? (
                  <Next onClick={() => book(h.id)}>Book appointment</Next>
                ) : (
                  <button onClick={() => act("accepting", { hospital: h.id })}>
                    {h.accepting ? "Pause ER intake" : "Resume ER intake"}
                  </button>
                )}
              </section>
            ))}
          </div>
        </>
      )}{" "}
    </>
  );
}
export function Appointments({
  hospitalId,
  desk = false,
}: {
  hospitalId: number;
  desk?: boolean;
}) {
  const { s, act } = useApp();
  const [hid, choose] = useState(hospitalId),
    [edit, set] = useState<Row | null>(null);
  const h = s.hospitals.find((x) => x.id === hid)!;
  const priorities = ["Emergency", "High", "Standard"];
  const items = s.appointments
    .filter((i) => !desk || i.hospital === hospitalId)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (desk
          ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
          : 0) ||
        a.slot.localeCompare(b.slot) ||
        a.token - b.token,
    );
  return (
    <>
      {!desk && (
        <section className="panel">
          <h3>{edit ? "Reschedule appointment" : "Book a consultation"}</h3>
          <form
            key={edit?.id || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const v = data(e.currentTarget);
              if (
                await act(
                  edit ? "reschedule" : "book",
                  { ...v, id: edit?.id, hospital: hid, doctor: +v.doctor },
                  "Appointment confirmed",
                )
              )
                set(null);
            }}
          >
            <div className="fields">
              <label>
                Hospital
                <select value={hid} onChange={(e) => choose(+e.target.value)}>
                  {s.hospitals.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Doctor
                <select
                  name="doctor"
                  required
                  key={hid}
                  defaultValue={edit?.doctor}
                >
                  {h.doctors
                    .filter((d) => d.on)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} · {d.specialty} · ₹{d.fee}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Date
                <input
                  type="date"
                  name="date"
                  required
                  min={localDate(new Date())}
                  defaultValue={edit?.date || tomorrow()}
                />
              </label>
              <label>
                Time
                <select name="slot" defaultValue={edit?.slot}>
                  {["09", "10", "11", "12", "14", "15", "16", "17"].map((k) => (
                    <option key={k}>{k}:00</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="actions">
              <Submit>{edit ? "Save new slot" : "Book & get token"}</Submit>
              {edit && (
                <button type="button" onClick={() => set(null)}>
                  Keep current slot
                </button>
              )}
            </div>
          </form>
        </section>
      )}
      <section className="panel">
        <h3>{desk ? "OPD queue" : "Your appointments"}</h3>
        {!items.length && <Empty>No appointments</Empty>}
        {items.map((i) => {
          const site = s.hospitals.find((x) => x.id === i.hospital)!;
          return (
            <div key={i.id} className="row wrap">
              <span className="tile">#{i.token}</span>
              <div className="grow">
                <b>
                  {desk ? i.name : site.name} · {site.doctors[i.doctor].name}
                </b>
                <small>
                  {day(i.date)} · {i.slot} · {i.priority}
                </small>
              </div>
              {i.status !== "Booked" ? (
                <Badge>{i.status}</Badge>
              ) : desk ? (
                <>
                  <select
                    aria-label="Priority"
                    className="compact"
                    value={i.priority}
                    onChange={(e) =>
                      act("priority", { id: i.id, priority: e.target.value })
                    }
                  >
                    {priorities.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  <button onClick={() => act("seen", { id: i.id })}>
                    Mark seen
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      set(i);
                      choose(i.hospital);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Reschedule
                  </button>
                  <button onClick={() => act("cancelBooking", { id: i.id })}>
                    Cancel
                  </button>
                </>
              )}
            </div>
          );
        })}
      </section>
    </>
  );
}
export function Records({ history = false }: { history?: boolean }) {
  const { s } = useApp();
  const list = s.records.filter(
    (r) =>
      history === ["Lab report", "Radiology", "Visit note"].includes(r.kind),
  );
  return (
    <>
      <section className="panel">
        <h3>
          {history
            ? "Reports & visit notes"
            : "Prescriptions, invoices & insurance"}
        </h3>
        {!list.length && <Empty>No documents yet</Empty>}
        {list.map((r) => (
          <article key={r.id}>
            <div className="line">
              <b>{r.kind}</b>
              <small>{dateTime(r.time)}</small>
            </div>
            <p>{r.note}</p>
            <small>{s.hospitals.find((h) => h.id === r.hospital)?.name}</small>
          </article>
        ))}
      </section>
      {history && (
        <section className="panel">
          <h3>Emergency history</h3>
          {s.history.length ? (
            <Past items={s.history} />
          ) : (
            <Empty>No previous cases</Empty>
          )}
        </section>
      )}
    </>
  );
}
function Profile() {
  const { s, act } = useApp();
  return (
    <>
      <section className="panel">
        <h3>{s.name}</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act("profile", data(e.currentTarget), "Profile saved");
          }}
        >
          <div className="fields">
            {Object.entries({
              age: "Age",
              height: "Height (cm)",
              blood: "Blood group",
              allergies: "Allergies",
              contact: "Emergency contact",
            }).map(([k, v]) => (
              <label key={k}>
                {v}
                <input name={k} defaultValue={s.profile[k]} required />
              </label>
            ))}
            <label>
              Area
              <select name="area" defaultValue={s.profile.area}>
                {Object.keys(s.areas).map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
          </div>
          <Submit>Save profile</Submit>
        </form>
      </section>
      <section className="panel">
        <h3>Track health metrics</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act("metrics", data(e.currentTarget), "Reading saved");
          }}
        >
          <div className="fields">
            {Object.entries({
              pulse: "Pulse (bpm)",
              bp: "Blood pressure (mmHg)",
              glucose: "Glucose (mg/dL)",
              weight: "Weight (kg)",
            }).map(([k, v]) => (
              <label key={k}>
                {v}
                <input name={k} required defaultValue={s.metrics[0]?.[k]} />
              </label>
            ))}
          </div>
          <Submit>Add reading</Submit>
        </form>
        {s.metrics.map((m) => (
          <article key={m.time}>
            <small>{dateTime(m.time)}</small>
            <p>
              {m.pulse} bpm · {m.bp} mmHg · {m.glucose} mg/dL · {m.weight} kg ·
              BMI {(m.weight / (s.profile.height / 100) ** 2).toFixed(1)}
            </p>
          </article>
        ))}
      </section>
    </>
  );
}
export function Patient({ page }: { page: string }) {
  const { s, sos, go, chat } = useApp();
  const h = s.hospitals.find((i) => i.accepting) || s.hospitals[0];
  const [hid, choose] = useState(h.id);
  const m = s.metrics[0];
  const ap = s.appointments
    .filter(
      (i) =>
        i.status === "Booked" && new Date(i.date + "T" + i.slot) > new Date(),
    )
    .sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot))[0];
  if (page === "Emergency SOS" && s.case) return <CasePanel />;
  if (page === "Nearby hospitals")
    return (
      <Directory
        book={(id) => {
          choose(id);
          go("Appointments");
        }}
      />
    );
  if (page === "Appointments") return <Appointments hospitalId={hid} />;
  if (page === "E-hospital") return <Records />;
  if (page === "Medical history") return <Records history />;
  if (page === "Health profile") return <Profile />;
  return (
    <>
      <section className="panel help">
        <div>
          <small>
            <MapPin />
            {s.profile.area}, Nagpur
          </small>
          <h2>{s.case ? "Your SOS is active" : "Emergency assistance"}</h2>
          <p>
            {s.case
              ? s.case.id + " · " + s.case.stage
              : "Training workflow only. For a real emergency in Maharashtra, call 108."}
          </p>
          <button className="primary" onClick={() => sos()}>
            <Siren />
            {s.case ? "Track emergency" : "Emergency SOS"}
          </button>
        </div>
        <img src="/ambulance.png" alt="" />
      </section>
      {!s.case && (
        <div className="actions wrap">
          <b>Quick scenarios</b>
          {["Chest pain", "Breathlessness", "Accident", "Burn"].map((v) => (
            <button key={v} onClick={() => sos(v)}>
              {v}
            </button>
          ))}
        </div>
      )}
      <div className="grid two">
        <section className="panel">
          <div className="line">
            <Hospital />
            <Badge>{h.score + "/99 match"}</Badge>
          </div>
          <h3>{h.name}</h3>
          <p>
            {h.km} km · {h.minutes} min wait · {h.er} ER beds
          </p>
          <small>Training site</small>
          <Next onClick={() => go("Nearby hospitals")}>Public directory</Next>
        </section>
        <section className="panel">
          <CalendarDays />
          <h3>{ap ? "Next appointment" : "Book an appointment"}</h3>
          <p>
            {ap
              ? day(ap.date) + " · " + ap.slot + " · Token #" + ap.token
              : "Choose a hospital and time slot."}
          </p>
          <Next onClick={() => go("Appointments")}>Appointments</Next>
        </section>
      </div>
      <div className="line">
        <h3>Health metrics</h3>
        <Next onClick={() => go("Health profile")}>Add reading</Next>
      </div>
      {m && (
        <Stats
          items={[
            ["Pulse", m.pulse, "bpm"],
            ["Blood pressure", m.bp, "mmHg"],
            ["Glucose", m.glucose, "mg/dL"],
            ["Weight", m.weight, "kg"],
          ]}
        />
      )}
      <Readings />
      <button onClick={chat}>
        <MessageCircleHeart /> Ask Nani
      </button>
    </>
  );
}
