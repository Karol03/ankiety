import { useState } from "react";

export default function LoginPage({
  onLogin,
  onRegister,
  registrationClosedMessage = null,
}: {
  onLogin: (identifier: string, password: string) => Promise<void>;
  onRegister: () => void;
  registrationClosedMessage?: string | null;
}) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try { await onLogin(identifier, password); } catch (e) { setError((e as Error).message); }
  }
  return (
    <main className="card auth-card">
      <div className="page-intro">
        <span className="eyebrow">Private dinner / guest access</span>
        <h1>Sign in</h1>
        <p className="editorial-lede">Your place is reserved. Enter your details to continue.</p>
      </div>
      <form onSubmit={submit}>
        <label className="field">
          <span className="field-label">Identifier</span>
          <input aria-label="Identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Identifier" />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input aria-label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
        </label>
        <button className="button button-primary" type="submit">Sign in</button>
      </form>
      {error && <p className="message error" role="alert">{error}</p>}
      {registrationClosedMessage
        ? <p className="message error" data-testid="registration-closed">{registrationClosedMessage}</p>
        : <button className="button button-link" onClick={onRegister}>Create an account</button>}
    </main>
  );
}
