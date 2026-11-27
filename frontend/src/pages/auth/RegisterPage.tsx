import { useState } from "react";
import type { ApiRequestError } from "../../services/apiClient";
import { pl } from "../../i18n/pl";
import { registrationError } from "./credentialValidation";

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
    const validationError = registrationError(name, identifier);
    if (validationError) {
      setError(validationError);
      return;
    }
    try { await onRegister(name, identifier, password); } catch (e) {
      setError((e as Error).message);
      if ((e as ApiRequestError).code === "registration_closed") onClosed?.((e as Error).message);
    }
  }
  return (
    <main className="card auth-card">
      <div className="page-intro">
        <span className="eyebrow">{pl.auth.eyebrow}</span>
        <h1>{pl.auth.createAccount}</h1>
        <p className="editorial-lede">{pl.auth.registerLead}</p>
      </div>
      <form onSubmit={submit} noValidate>
        <label className="field">
          <span className="field-label">{pl.auth.name}</span>
          <input aria-label={pl.auth.name} required autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={pl.auth.name} />
        </label>
        <label className="field">
          <span className="field-label">{pl.auth.email}</span>
          <input aria-label={pl.auth.email} required type="email" autoComplete="email" inputMode="email" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder={pl.auth.email} />
        </label>
        <label className="field">
          <span className="field-label">{pl.auth.password}</span>
          <input aria-label={pl.auth.password} required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={pl.auth.passwordHint} />
        </label>
        <button className="button button-primary" type="submit" disabled={!!closedMessage}>{pl.auth.createAccount}</button>
      </form>
      {closedMessage ? <p className="message error" role="alert">{closedMessage}</p> : error && <p className="message error" role="alert">{error}</p>}
      <button className="button button-link" onClick={onBack}>{pl.auth.backToSignIn}</button>
    </main>
  );
}
