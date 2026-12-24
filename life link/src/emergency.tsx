import { useEffect, useState } from "react";
import { Siren, ShieldCheck } from "lucide-react";
import { Dialog, Demo, useApp, data, type Row } from "./shared";
export default function Emergency({
  initial,
  close,
  error,
}: {
  initial: string;
  close: () => void;
  error: string;
}) {
  const { s, act, go } = useApp();
  const [step, next] = useState(0),
    [n, count] = useState(10),
    [otp, code] = useState(""),
    [busy, setBusy] = useState(false);
  const [values, update] = useState<Row>({
    symptoms: initial,
    oxygen: 98,
    pulse: 78,
    bp: 120,
    temperature: 98.6,
    age: s.profile.age,
  });
  useEffect(() => {
    if (step !== 1) return;
    if (n <= 0) {
      next(2);
      return;
    }
    const id = setTimeout(() => count(n - 1), 1000);
    return () => clearTimeout(id);
  }, [step, n]);
  const presets: Row = {
    Critical: ["Chest pain", 86, 140, 82, 98.6],
    Urgent: ["Fracture", 94, 85, 121, 98.6],
    Stable: ["Routine observation", 98, 78, 118, 98.6],
  };
  return (
    <Dialog
      title={
        [
          "Confirm emergency SOS",
          "Cancellation window",
          "Verify demo code",
          "Simulate an assessment",
        ][step]
      }
      close={close}
    >
      <Demo />
      {step === 0 && (
        <>
          <div className="siren">
            <Siren />
          </div>
          <p>
            This starts a practice scenario. No ambulance will be sent. For a
            real emergency, contact local emergency services immediately.
          </p>
          <button className="primary wide" onClick={() => next(1)}>
            Confirm emergency SOS
          </button>
        </>
      )}
      {step === 1 && (
        <>
          <div className="count">{n}</div>
          <p>Seconds until verification. You can cancel at any time.</p>
          <button className="wide" onClick={() => next(2)}>
            Skip to OTP
          </button>
        </>
      )}
      {step === 2 && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act("otp", { otp })) next(3);
          }}
        >
          <label>
            Six-digit demo code
            <input
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => code(e.target.value)}
            />
          </label>
          <button type="button" onClick={() => code("123456")}>
            Auto-fill 123456
          </button>
          <button className="primary">
            <ShieldCheck /> Verify & continue
          </button>
        </form>
      )}
      {step === 3 && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            if (await act("dispatch", data(e.currentTarget))) {
              go("Emergency SOS");
              close();
            }
            setBusy(false);
          }}
        >
          <small>
            Choose a fictional scenario. These rules are unvalidated and cannot
            assess your health.
          </small>
          <div className="actions">
            {Object.keys(presets).map((k) => (
              <button
                type="button"
                key={k}
                className={k}
                onClick={() => {
                  const [symptoms, oxygen, pulse, bp, temperature] = presets[k];
                  update({
                    ...values,
                    symptoms,
                    oxygen,
                    pulse,
                    bp,
                    temperature,
                  });
                }}
              >
                {k}
              </button>
            ))}
          </div>
          <label>
            Pickup area
            <select name="area" defaultValue={s.profile.area}>
              {Object.keys(s.areas).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <div className="fields">
            {Object.entries({
              symptoms: "Scenario / symptoms",
              oxygen: "SpO₂ (%)",
              pulse: "Pulse (bpm)",
              bp: "Systolic BP (mmHg)",
              temperature: "Temperature (°F)",
              age: "Age (years)",
            }).map(([key, title]) => (
              <label key={key}>
                {title}
                <input
                  required
                  type={key === "symptoms" ? "text" : "number"}
                  step="any"
                  name={key}
                  value={values[key]}
                  onChange={(e) => update({ ...values, [key]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <button className="primary" disabled={busy}>
            <Siren /> Dispatch ambulance & pre-alert hospital
          </button>
        </form>
      )}
      {error && <p className="error">{error}</p>}
      <button className="link wide" onClick={close}>
        Cancel SOS
      </button>
    </Dialog>
  );
}
