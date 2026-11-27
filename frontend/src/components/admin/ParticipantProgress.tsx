import type { ParticipantQuestionProgress } from "../../types/api";

export function progressSummary(questions: ParticipantQuestionProgress[]) {
  return {
    answered: questions.filter((question) => question.answered).length,
    total: questions.length,
  };
}

export default function ParticipantProgress({ questions }: { questions: ParticipantQuestionProgress[] }) {
  return (
    <div className="participant-progress" aria-label="Postęp odpowiedzi">
      {questions.map((question) => (
        <span
          className={`progress-chip ${question.answered ? "is-answered" : "is-unanswered"}`}
          key={question.question_id}
          title={question.prompt}
        >
          {question.answered ? "Udzielono odpowiedzi" : "Otwarte"}
        </span>
      ))}
    </div>
  );
}
