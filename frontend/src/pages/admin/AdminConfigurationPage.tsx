import { useEffect, useState } from "react";
import { getStatisticsConfiguration, saveStatisticsConfiguration } from "../../services/adminClient";
import RegistrationControl from "../../components/admin/RegistrationControl";
import type { StatisticsConfiguration } from "../../types/api";
import { pl } from "../../i18n/pl";

export default function AdminConfigurationPage() {
  const [configuration, setConfiguration] = useState<StatisticsConfiguration | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [rulesText, setRulesText] = useState("{}");

  useEffect(() => {
    getStatisticsConfiguration().then((next) => {
      setConfiguration(next);
      setRulesText(JSON.stringify(next.compilation_rules, null, 2));
    }).catch((e) => setError(e.message));
  }, []);

  async function save() {
    if (!configuration) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const next = await saveStatisticsConfiguration({ ...configuration, compilation_rules: JSON.parse(rulesText) });
      setConfiguration(next);
      setRulesText(JSON.stringify(next.compilation_rules, null, 2));
      setMessage("Konfiguracja statystyk została zapisana.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <>
  <RegistrationControl />
  <section className="card">
    <p className="eyebrow">Konfiguracja statystyk</p>
    <h2>Wybierz pola do prezentacji</h2>
    <p className="caption">Wpisz identyfikatory pytań, które mają zostać uwzględnione. Reguły kompilacji można rozszerzać bez zmiany zebranych odpowiedzi.</p>
    {configuration && <fieldset>
      <legend>Pytania uwzględnione w statystykach</legend>
      <input aria-label="Wybrane identyfikatory pytań" value={configuration.selected_question_ids.join(", ")} onChange={(e) => setConfiguration({ ...configuration, selected_question_ids: e.target.value.split(",").map((id) => id.trim()).filter(Boolean) })} placeholder="pytanie-1, pytanie-2" />
      <label>Reguły kompilacji<textarea aria-label="Reguły kompilacji" value={rulesText} onChange={(e) => setRulesText(e.target.value)} /></label>
      <button className="button" disabled={busy} onClick={save}>{pl.common.save} konfigurację</button>
    </fieldset>}
    {message && <p className="status">{message}</p>}
    {error && <p className="error">{error}</p>}
  </section>
  </>;
}
