import { useEffect, useState } from "react";
import { api } from "../../services/apiClient";

type ScriptEnvironment = {
  python_version: string;
  libraries: Array<{ name: string; version: string; description: string }>;
  timeout_seconds: number;
};

let cached: Promise<ScriptEnvironment> | null = null;

/** What question scripts can use, as reported by the server. */
export default function ScriptEnvironmentNote() {
  const [environment, setEnvironment] = useState<ScriptEnvironment | null>(null);

  useEffect(() => {
    cached ??= api<ScriptEnvironment>("/admin/scripts/environment");
    let active = true;
    cached.then((value) => { if (active) setEnvironment(value); }).catch(() => { cached = null; });
    return () => { active = false; };
  }, []);

  return (
    <details className="script-environment">
      <summary>Dostępne biblioteki i ograniczenia</summary>
      <ul>
        <li>
          Python {environment?.python_version ?? "3"} z pełną biblioteką standardową, np. <code>json</code>, <code>re</code>,{" "}
          <code>datetime</code>, <code>math</code>, <code>random</code>, <code>urllib</code>, <code>smtplib</code>, <code>csv</code>.
        </li>
        {environment?.libraries.map((library) => (
          <li key={library.name}>
            <code>{library.name}</code> {library.version} – {library.description}
          </li>
        ))}
        <li>Zmienna <code>answer</code> zawiera odpowiedź: tekst, liczbę lub <code>{"{\"value\": …, \"unit\": …}"}</code> dla liczby z jednostkami.</li>
        <li>Limit czasu: {environment?.timeout_seconds ?? 10} s. Inne biblioteki nie są zainstalowane – <code>import</code> zakończy się błędem.</li>
      </ul>
    </details>
  );
}
