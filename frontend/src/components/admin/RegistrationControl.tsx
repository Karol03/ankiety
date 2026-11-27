import { useEffect, useState } from "react";
import { getRegistration, updateRegistration } from "../../services/adminClient";
import type { RegistrationAdminState } from "../../types/api";

export function durationToMinutes(value: string, unit: "minutes" | "hours"): number | null | "invalid" {
  if (!value.trim()) return null;
  const amount = Number(value);
  const minutes = unit === "hours" ? amount * 60 : amount;
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 10080 ? minutes : "invalid";
}

export function describeRegistration(state: RegistrationAdminState): string {
  if (!state.open) return "Closed";
  return state.open_until ? `Open until ${new Date(state.open_until).toLocaleString()}` : "Open";
}

export default function RegistrationControl() {
  const [state, setState] = useState<RegistrationAdminState | null>(null);
  const [duration, setDuration] = useState("");
  const [unit, setUnit] = useState<"minutes" | "hours">("minutes");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    getRegistration().then(setState).catch((e) => setError(e.message));
  }, []);

  async function change(enabled: boolean) {
    setError(""); setMessage("");
    const minutes = enabled ? durationToMinutes(duration, unit) : null;
    if (minutes === "invalid") {
      setError("Duration must be a whole number of minutes between 1 and 10080 (7 days).");
      return;
    }
    setBusy(true);
    try {
      const next = await updateRegistration({ enabled, duration_minutes: minutes });
      setState(next);
      setMessage(`Registration is now ${describeRegistration(next).toLowerCase()}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="card" aria-label="Registration">
    <p className="eyebrow">Registration</p>
    <h2>New participant sign-ups</h2>
    {state && <>
      <p className="status" data-testid="registration-state">{describeRegistration(state)}</p>
      {!state.open || state.open_until ? <>
        <label className="field">
          <span className="field-label">Open for (optional)</span>
          <input aria-label="Registration duration" type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="No time limit" />
        </label>
        <select aria-label="Duration unit" value={unit} onChange={(e) => setUnit(e.target.value as "minutes" | "hours")}>
          <option value="minutes">minutes</option>
          <option value="hours">hours</option>
        </select>
        <button className="button" disabled={busy} onClick={() => change(true)}>Enable registration</button>
      </> : null}
      {state.open && <button className="button button-secondary" disabled={busy} onClick={() => change(false)}>Disable registration</button>}
    </>}
    {message && <p className="status">{message}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
