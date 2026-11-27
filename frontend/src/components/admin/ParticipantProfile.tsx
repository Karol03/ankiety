import { useState } from "react";
import type { ParticipantProfile as Profile } from "../../types/api";
import ResponseScriptEditor from "./ResponseScriptEditor";
import { formatNumberAnswer } from "../survey/responseFormats";

type ProfileResponse = Profile["responses"][number];

export function hasScript(response: Pick<ProfileResponse, "script">): boolean {
  return response.script !== null;
}

export default function ParticipantProfile({ profile }: { profile: Profile }) {
  const [scripts, setScripts] = useState<Record<string, ProfileResponse["script"]>>({});
  const scriptFor = (response: ProfileResponse) =>
    response.response_id in scripts ? scripts[response.response_id] : response.script;

  return (
    <div className="participant-profile">
      {profile.responses.length === 0 ? (
        <p className="admin-state">Ten uczestnik nie przesłał jeszcze żadnych odpowiedzi.</p>
      ) : (
        profile.responses.map((response) => {
          const script = scriptFor(response);
          return (
            <article className="profile-response" key={`${response.question_id}-${response.question_revision}`}>
              <p className="eyebrow">{response.question_id}{hasScript({ script }) ? <span className="badge script-badge"> Skrypt</span> : null}</p>
              <h3>{response.prompt}</h3>
              <p>{typeof response.response === "object" && response.response !== null && "unit" in response.response ? formatNumberAnswer(response.response) : typeof response.response === "object" ? JSON.stringify(response.response) : String(response.response)}</p>
              <ResponseScriptEditor
                responseId={response.response_id}
                script={script}
                onChange={(next) => setScripts((current) => ({ ...current, [response.response_id]: next }))}
              />
            </article>
          );
        })
      )}
    </div>
  );
}
