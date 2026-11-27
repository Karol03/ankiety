import type { ParticipantProfile } from "../../types/api";

export default function ParticipantProfile({ profile }: { profile: ParticipantProfile }) {
  return (
    <div className="participant-profile">
      {profile.responses.length === 0 ? (
        <p className="admin-state">This participant has not submitted any responses.</p>
      ) : (
        profile.responses.map((response) => (
          <article className="profile-response" key={`${response.question_id}-${response.question_revision}`}>
            <p className="eyebrow">{response.question_id}</p>
            <h3>{response.prompt}</h3>
            <p>{typeof response.response === "object" ? JSON.stringify(response.response) : String(response.response)}</p>
          </article>
        ))
      )}
    </div>
  );
}
