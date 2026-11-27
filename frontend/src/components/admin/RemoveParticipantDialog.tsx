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
        <p className="eyebrow">Irreversible action</p>
        <h2 id="remove-participant-title">Remove {participant.identifier}?</h2>
        <p>Access will be revoked and all responses will be permanently deleted.</p>
        <div className="button-row">
          <button className="button button-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="button button-danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Removing…" : "Confirm removal"}
          </button>
        </div>
      </section>
    </div>
  );
}
