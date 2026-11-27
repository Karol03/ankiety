import type { Participant } from "../../types/api";
import ParticipantProgress from "./ParticipantProgress";

export default function ParticipantList({
  participants,
  onProfile,
  onRemove,
}: {
  participants: Participant[];
  onProfile: (participant: Participant) => void;
  onRemove: (participant: Participant) => void;
}) {
  return (
    <div className="participant-list" role="list">
      {participants.map((participant) => (
        <article className="participant-row" key={participant.id} role="listitem">
          <div className="participant-identity">
            <strong>{participant.identifier}</strong>
            <span className="caption">
              {participant.answered_count} of {participant.question_count} questions answered
            </span>
          </div>
          <ParticipantProgress questions={participant.questions} />
          <div className="participant-actions">
            <button className="button button-secondary" onClick={() => onProfile(participant)}>
              Open profile
            </button>
            <button className="button button-danger" onClick={() => onRemove(participant)}>
              Remove
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
