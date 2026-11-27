import { useState } from "react";
import type { ApiRequestError } from "../../services/apiClient";

export default function RegisterPage({
  onRegister,
  onBack,
  closedMessage = null,
  onClosed,
}: {
  onRegister: (name: string, identifier: string, password: string) => Promise<void>;
  onBack: () => void;
  closedMessage?: string | null;
  onClosed?: (message: string) => void;
}) {
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try { await onRegister(name, identifier, password); } catch (e) {
      setError((e as Error).message);
      if ((e as ApiRequestError).code === "registration_closed") onClosed?.((e as Error).message);
    }
  }
  return (
    <main className="card auth-card">
      <div className="page-intro">
        <span className="eyebrow">Private dinner / guest access</span>
        <h1>Create account</h1>
        <p className="editorial-lede">A considered place at the table.</p>
      </div>
      <form onSubmit={submit}>
        <label className="field">
          <span className="field-label">Name</span>
          <input aria-label="Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        </label>
        <label className="field">
          <span className="field-label">Username</span>
          <input aria-label="Username" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Username" />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input aria-label="Password" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" />
        </label>
        <button className="button button-primary" type="submit" disabled={!!closedMessage}>Register</button>
      </form>
      {closedMessage ? <p className="message error" role="alert">{closedMessage}</p> : error && <p className="message error" role="alert">{error}</p>}
      <button className="button button-link" onClick={onBack}>Back to sign in</button>
    </main>
  );
}
