import { useEffect, useState } from "react";
import { api } from "../../services/apiClient";

type ReportSettings = {
  instructions: string;
  include_text_answers: boolean;
  include_raw_data: boolean;
  updated_at?: string | null;
};

const MAX_LENGTH = 15000;

const EXAMPLE = `Cel: raport dla organizatorów po kolacji degustacyjnej.
Skup się na: ocenie menu i obsługi, atmosferze, tym co goście chcieliby zmienić.
Struktura: 1) Podsumowanie wieczoru 2) Kuchnia 3) Atmosfera i towarzystwo 4) Rekomendacje na kolejną edycję.
Ton: ciepły, elegancki, bez żargonu. Długość: ok. 1–2 strony.
Porównuj pytania ze sobą (np. ocena wieczoru a ulubiony temat rozmów).`;

export default function ReportSettingsControl() {
  const [settings, setSettings] = useState<ReportSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<ReportSettings>("/admin/report-settings").then(setSettings).catch((e) => setError(e.message));
  }, []);

  async function save() {
    if (!settings) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const saved = await api<ReportSettings>("/admin/report-settings", {
        method: "PUT",
        body: JSON.stringify({
          instructions: settings.instructions,
          include_text_answers: settings.include_text_answers,
          include_raw_data: settings.include_raw_data,
        }),
      });
      setSettings(saved);
      setMessage("Ustawienia raportu zostały zapisane.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="card report-settings-card" aria-label="Raport PDF">
    <div>
      <p className="eyebrow">Raport PDF</p>
      <h2>Jak model ma przygotować raport</h2>
      <p className="field-help">
        Te wskazówki trafiają do modelu przy każdym „Pobierz PDF” na stronie Statystyki. Opisz, dla kogo jest raport,
        na czym ma się skupić, jaką ma mieć strukturę, ton i długość. Model zawsze opiera się wyłącznie na danych z ankiety.
      </p>
    </div>
    {settings && <>
      <label className="field">
        <span className="field-label">Instrukcje dla modelu</span>
        <textarea
          className="control report-instructions"
          aria-label="Instrukcje dla modelu"
          rows={9}
          maxLength={MAX_LENGTH}
          value={settings.instructions}
          placeholder={EXAMPLE}
          onChange={(e) => setSettings({ ...settings, instructions: e.target.value })}
        />
        <span className="field-help">
          {settings.instructions.length} / {MAX_LENGTH}
          {!settings.instructions && <> · <button type="button" className="button-inline" onClick={() => setSettings({ ...settings, instructions: EXAMPLE })}>Wstaw przykład</button></>}
        </span>
      </label>
      <label className="checkbox-field report-option">
        <input type="checkbox" checked={settings.include_text_answers} onChange={(e) => setSettings({ ...settings, include_text_answers: e.target.checked })} />
        <span>
          Przekaż modelowi odpowiedzi tekstowe
          <small className="field-help">Model może wtedy cytować i podsumowywać komentarze gości. Odpowiedzi zostaną wysłane do OpenAI.</small>
        </span>
      </label>
      <label className="checkbox-field report-option">
        <input type="checkbox" checked={settings.include_raw_data} onChange={(e) => setSettings({ ...settings, include_raw_data: e.target.checked })} />
        <span>
          Dołącz załącznik z danymi szczegółowymi
          <small className="field-help">Wykresy i liczby dla każdego pytania na końcu raportu. Bez tego PDF zawiera tylko tekst przygotowany przez model.</small>
        </span>
      </label>
      <div className="registration-actions">
        <button type="button" className="button button-primary" disabled={busy} onClick={save}>{busy ? "Zapisywanie…" : "Zapisz ustawienia raportu"}</button>
      </div>
    </>}
    {message && <p className="status" role="status">{message}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
