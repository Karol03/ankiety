import type { Participant } from "../../types/api";

export default function RemoveParticipantDialog({
  participant,
  busy,
  onCancel,
  onConfirm,
}: {
  participant: Participant;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="remove-participant-title">
        <p className="eyebrow">Działanie nieodwracalne</p>
        <h2 id="remove-participant-title">Usunąć {participant.identifier}?</h2>
        <p>Konto i wszystkie odpowiedzi zostaną trwale usunięte. Adres e-mail będzie można zarejestrować ponownie.</p>
        <div className="button-row">
          <button className="button button-secondary" onClick={onCancel} disabled={busy}>Anuluj</button>
          <button className="button button-danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Usuwanie…" : "Potwierdź usunięcie"}
          </button>
        </div>
      </section>
    </div>
  );
}
