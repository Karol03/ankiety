import { useEffect, useState } from "react";
import { getStatisticsConfiguration, saveStatisticsConfiguration } from "../../services/adminClient";
import RegistrationControl from "../../components/admin/RegistrationControl";
import type { StatisticsConfiguration } from "../../types/api";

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
      setMessage("Statistics configuration saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <>
  <RegistrationControl />
  <section className="card">
    <p className="eyebrow">Statistics configuration</p>
    <h2>Select fields for the presentation</h2>
    <p className="caption">Enter the configured question IDs to include. Compilation rules can be extended without changing collected responses.</p>
    {configuration && <fieldset>
      <legend>Questions included in statistics</legend>
      <input aria-label="Selected question IDs" value={configuration.selected_question_ids.join(", ")} onChange={(e) => setConfiguration({ ...configuration, selected_question_ids: e.target.value.split(",").map((id) => id.trim()).filter(Boolean) })} placeholder="question-id-1, question-id-2" />
      <label>Compilation rules<textarea aria-label="Compilation rules" value={rulesText} onChange={(e) => setRulesText(e.target.value)} /></label>
      <button className="button" disabled={busy} onClick={save}>Save configuration</button>
    </fieldset>}
    {message && <p className="status">{message}</p>}
    {error && <p className="error">{error}</p>}
  </section>
  </>;
}
