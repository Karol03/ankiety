export default function ConfirmDialog({
  eyebrow,
  title,
  body,
  confirmLabel,
  busyLabel,
  busy,
  onCancel,
  onConfirm,
}: {
  eyebrow: string;
  title: string;
  body: string;
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id="confirm-dialog-title">{title}</h2>
        <p>{body}</p>
        <div className="button-row">
          <button className="button button-secondary" onClick={onCancel} disabled={busy}>Anuluj</button>
          <button className="button button-danger" onClick={onConfirm} disabled={busy}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
