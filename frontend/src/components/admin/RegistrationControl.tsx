import { useEffect, useState } from "react";
import { getRegistration, updateRegistration } from "../../services/adminClient";
import type { RegistrationAdminState, RegistrationUpdate } from "../../types/api";

type Unit = "minutes" | "hours" | "days";
type Mode = "open" | "closed" | "duration" | "schedule";

const MAX_MINUTES = 10080;
const UNIT_MINUTES: Record<Unit, number> = { minutes: 1, hours: 60, days: 1440 };

const PRESETS: Array<{ label: string; amount: number; unit: Unit }> = [
  { label: "30 min", amount: 30, unit: "minutes" },
  { label: "1 godz.", amount: 1, unit: "hours" },
  { label: "2 godz.", amount: 2, unit: "hours" },
  { label: "4 godz.", amount: 4, unit: "hours" },
  { label: "1 dzień", amount: 1, unit: "days" },
  { label: "7 dni", amount: 7, unit: "days" },
];

const MODES: Array<{ value: Mode; title: string; hint: string }> = [
  { value: "open", title: "Otwarta", hint: "Bez limitu czasu" },
  { value: "closed", title: "Zamknięta", hint: "Nikt nie może się zarejestrować" },
  { value: "duration", title: "Na określony czas", hint: "Otwórz teraz na wybrany okres" },
  { value: "schedule", title: "W wybranym terminie", hint: "Wybierz datę i godzinę otwarcia oraz zamknięcia" },
];

export function durationToMinutes(value: string, unit: Unit): number | null | "invalid" {
  if (!value.trim()) return null;
  const minutes = Number(value) * UNIT_MINUTES[unit];
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= MAX_MINUTES ? minutes : "invalid";
}

const formatDate = (value: string | Date) =>
  new Date(value).toLocaleString("pl-PL", { dateStyle: "medium", timeStyle: "short" });

export function describeRegistration(state: RegistrationAdminState): string {
  if (state.enabled && !state.open && state.open_from && new Date(state.open_from) > new Date()) {
    return `Zaplanowana od ${formatDate(state.open_from)}${state.open_until ? ` do ${formatDate(state.open_until)}` : ""}`;
  }
  if (!state.open) return "Zamknięta";
  return state.open_until ? `Otwarta do ${formatDate(state.open_until)}` : "Otwarta";
}

function statusTone(state: RegistrationAdminState): "open" | "scheduled" | "closed" {
  if (state.open) return "open";
  if (state.enabled && state.open_from && new Date(state.open_from) > new Date()) return "scheduled";
  return "closed";
}

/** Value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function initialMode(state: RegistrationAdminState): Mode {
  if (!state.enabled) return "closed";
  if (state.open_from || state.open_until) return "schedule";
  return "open";
}

export default function RegistrationControl() {
  const [state, setState] = useState<RegistrationAdminState | null>(null);
  const [mode, setMode] = useState<Mode>("open");
  const [amount, setAmount] = useState("2");
  const [unit, setUnit] = useState<Unit>("hours");
  const [opensAt, setOpensAt] = useState("");
  const [closesAt, setClosesAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function load(next: RegistrationAdminState) {
    setState(next);
    setMode(initialMode(next));
    setOpensAt(next.open_from ? toLocalInput(new Date(next.open_from)) : toLocalInput(new Date()));
    setClosesAt(next.open_until ? toLocalInput(new Date(next.open_until)) : "");
  }

  useEffect(() => {
    getRegistration().then(load).catch((e) => setError(e.message));
  }, []);

  const minutes = durationToMinutes(amount, unit);
  const durationEnd = typeof minutes === "number" ? new Date(Date.now() + minutes * 60000) : null;

  function buildUpdate(): RegistrationUpdate | string {
    if (mode === "closed") return { enabled: false };
    if (mode === "open") return { enabled: true };
    if (mode === "duration") {
      if (typeof minutes !== "number") return "Czas trwania musi wynosić od 1 minuty do 7 dni (pełne minuty).";
      return { enabled: true, duration_minutes: minutes };
    }
    const start = opensAt ? new Date(opensAt) : null;
    const end = closesAt ? new Date(closesAt) : null;
    if (!start && !end) return "Wybierz datę otwarcia lub zamknięcia.";
    if (end && end <= new Date()) return "Termin zamknięcia musi być w przyszłości.";
    if (start && end && start >= end) return "Otwarcie musi nastąpić przed zamknięciem.";
    return { enabled: true, open_from: start?.toISOString() ?? null, open_until: end?.toISOString() ?? null };
  }

  async function apply() {
    setError(""); setMessage("");
    const update = buildUpdate();
    if (typeof update === "string") { setError(update); return; }
    setBusy(true);
    try {
      const next = await updateRegistration(update);
      load(next);
      setMessage(`Zapisano. Rejestracja: ${describeRegistration(next).toLowerCase()}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="card registration-card" aria-label="Rejestracja">
    <div className="registration-header">
      <div>
        <p className="eyebrow">Rejestracja</p>
        <h2>Rejestracja nowych uczestników</h2>
      </div>
      {state && <p className={`registration-status is-${statusTone(state)}`} data-testid="registration-state">
        <span className="registration-status-dot" aria-hidden="true" />
        {describeRegistration(state)}
      </p>}
    </div>

    {state && <>
      <fieldset className="registration-modes">
        <legend className="field-label">Tryb rejestracji</legend>
        {MODES.map((option) => (
          <label key={option.value} className={`registration-mode${mode === option.value ? " is-selected" : ""}`}>
            <input type="radio" name="registration-mode" value={option.value} checked={mode === option.value} onChange={() => setMode(option.value)} />
            <span className="registration-mode-title">{option.title}</span>
            <span className="registration-mode-hint">{option.hint}</span>
          </label>
        ))}
      </fieldset>

      {mode === "duration" && <div className="registration-panel">
        <span className="field-label">Czas trwania</span>
        <div className="registration-presets" role="group" aria-label="Szybki wybór czasu">
          {PRESETS.map((preset) => {
            const active = amount === String(preset.amount) && unit === preset.unit;
            return <button key={preset.label} type="button" className={`registration-preset${active ? " is-active" : ""}`} aria-pressed={active}
              onClick={() => { setAmount(String(preset.amount)); setUnit(preset.unit); }}>{preset.label}</button>;
          })}
        </div>
        <div className="registration-duration">
          <input aria-label="Czas trwania rejestracji" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select aria-label="Jednostka czasu" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
            <option value="minutes">minut</option>
            <option value="hours">godzin</option>
            <option value="days">dni</option>
          </select>
        </div>
        <p className="field-help">
          {durationEnd ? <>Rejestracja zostanie otwarta teraz i zamknie się {formatDate(durationEnd)}.</> : "Podaj od 1 minuty do 7 dni."}
        </p>
      </div>}

      {mode === "schedule" && <div className="registration-panel">
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Otwarcie</span>
            <input aria-label="Data i godzina otwarcia" type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} />
            <small className="field-help">Puste lub w przeszłości – otwiera od razu.</small>
          </label>
          <label className="field">
            <span className="field-label">Zamknięcie</span>
            <input aria-label="Data i godzina zamknięcia" type="datetime-local" value={closesAt} min={opensAt || undefined} onChange={(e) => setClosesAt(e.target.value)} />
            <small className="field-help">Puste – bez terminu zamknięcia.</small>
          </label>
        </div>
      </div>}

      <div className="registration-actions">
        <button type="button" className="button button-primary" disabled={busy} onClick={apply}>{busy ? "Zapisywanie…" : "Zastosuj"}</button>
      </div>
    </>}
    {message && <p className="status" role="status">{message}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
