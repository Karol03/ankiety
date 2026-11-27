import { useState } from "react";

export default function RegisterPage({
  onRegister,
  onBack,
}: {
  onRegister: (identifier: string, password: string) => Promise<void>;
  onBack: () => void;
}) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try { await onRegister(identifier, password); } catch (e) { setError((e as Error).message); }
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
          <span className="field-label">Identifier</span>
          <input aria-label="Identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Identifier" />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input aria-label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" />
        </label>
        <button className="button button-primary" type="submit">Register</button>
      </form>
      {error && <p className="message error" role="alert">{error}</p>}
      <button className="button button-link" onClick={onBack}>Back to sign in</button>
    </main>
  );
}
