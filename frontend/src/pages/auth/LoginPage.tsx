import { useState } from "react";
import { pl } from "../../i18n/pl";
import { isValidEmail } from "./credentialValidation";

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
    if (!isValidEmail(identifier)) {
      setError(pl.auth.invalidEmail);
      return;
    }
    try { await onLogin(identifier, password); } catch (e) { setError((e as Error).message); }
  }
  return (
    <main className="card auth-card">
      <div className="page-intro">
        <span className="eyebrow">{pl.auth.eyebrow}</span>
        <h1>{pl.auth.signIn}</h1>
        <p className="editorial-lede">{pl.auth.signInLead}</p>
      </div>
      <form onSubmit={submit} noValidate>
        <label className="field">
          <span className="field-label">{pl.auth.email}</span>
          <input aria-label={pl.auth.email} required type="email" autoComplete="email" inputMode="email" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder={pl.auth.email} />
        </label>
        <label className="field">
          <span className="field-label">{pl.auth.password}</span>
          <input aria-label={pl.auth.password} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={pl.auth.password} />
        </label>
        <button className="button button-primary" type="submit">{pl.auth.signIn}</button>
      </form>
      {error && <p className="message error" role="alert">{error}</p>}
      <button className="button button-link" onClick={onRegister}>{pl.auth.createAccount}</button>
      {registrationClosedMessage && <p className="message error" role="alert" data-testid="registration-closed">{registrationClosedMessage}</p>}
    </main>
  );
}
