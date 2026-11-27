import type { ParticipantProfile as Profile, ScriptRun } from "../../types/api";
import { formatNumberAnswer } from "../survey/responseFormats";

const SCRIPT_STATUS_LABELS: Record<ScriptRun["status"], string> = {
  running: "Skrypt w toku",
  succeeded: "Skrypt wykonany",
  failed: "Błąd skryptu",
  timed_out: "Przekroczono czas skryptu",
};

export function ScriptRunView({ run }: { run: ScriptRun }) {
  return (
    <div className={`script-run is-${run.status}`}>
      <p className="script-run-status">{SCRIPT_STATUS_LABELS[run.status]}</p>
      {run.output ? <pre className="script-run-output"><code>{run.output}</code></pre> : null}
      {run.error ? <pre className="script-run-output script-run-error"><code>{run.error}</code></pre> : null}
    </div>
  );
}

export default function ParticipantProfile({
  profile,
  onClearAnswer,
}: {
  profile: Profile;
  onClearAnswer?: (response: Profile["responses"][number]) => void;
}) {
  return (
    <div className="participant-profile">
      {profile.responses.length === 0 ? (
        <p className="admin-state">Ten uczestnik nie przesłał jeszcze żadnych odpowiedzi.</p>
      ) : (
        profile.responses.map((response) => (
          <article className="profile-response" key={`${response.question_id}-${response.question_revision}`}>
            <div className="profile-response-header">
              <p className="eyebrow">{response.question_id}</p>
              {onClearAnswer ? (
                <button type="button" className="button button-ghost" onClick={() => onClearAnswer(response)}>
                  Wyczyść odpowiedź
                </button>
              ) : null}
            </div>
            <h3>{response.prompt}</h3>
            <p>{typeof response.response === "object" && response.response !== null && "unit" in response.response ? formatNumberAnswer(response.response) : typeof response.response === "object" ? JSON.stringify(response.response) : String(response.response)}</p>
            {response.script_run ? <ScriptRunView run={response.script_run} /> : null}
          </article>
        ))
      )}
    </div>
  );
}
