import type { AdminQuestion } from "../../types/api";

export default function DeleteQuestionDialog({
  question,
  busy,
  onCancel,
  onConfirm,
}: {
  question: AdminQuestion;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="delete-question-title">
        <p className="eyebrow">Usuwanie pytania</p>
        <h2 id="delete-question-title">Usunąć pytanie „{question.prompt}”?</h2>
        <p>Pytanie zniknie z ankiety i statystyk. Zebrane wcześniej odpowiedzi zostaną zachowane.</p>
        <div className="button-row">
          <button type="button" className="button button-secondary" onClick={onCancel} disabled={busy}>Anuluj</button>
          <button type="button" className="button button-danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Usuwanie…" : "Usuń pytanie"}
          </button>
        </div>
      </section>
    </div>
  );
}
