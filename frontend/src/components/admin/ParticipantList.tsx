import type { Participant } from "../../types/api";
import ParticipantProgress from "./ParticipantProgress";

export default function ParticipantList({
  participants,
  onProfile,
  onClear,
  onRemove,
}: {
  participants: Participant[];
  onProfile: (participant: Participant) => void;
  onClear: (participant: Participant) => void;
  onRemove: (participant: Participant) => void;
}) {
  return (
    <div className="participant-list" role="list">
      {participants.map((participant) => (
        <article className="participant-row" key={participant.id} role="listitem">
          <div className="participant-identity">
            <strong>{participant.identifier}</strong>
            <span className="caption">
              Udzielono odpowiedzi na {participant.answered_count} z {participant.question_count} pytań
            </span>
          </div>
          <ParticipantProgress questions={participant.questions} />
          <div className="participant-actions">
            <button className="button button-secondary" onClick={() => onProfile(participant)}>
              Otwórz profil
            </button>
            <button className="button button-secondary" onClick={() => onClear(participant)} disabled={participant.answered_count === 0}>
              Wyczyść odpowiedzi
            </button>
            <button className="button button-danger" onClick={() => onRemove(participant)}>
              Usuń
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
