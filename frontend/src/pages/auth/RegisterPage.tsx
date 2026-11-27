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
    <main className="card">
      <h1>Create account</h1>
      <form onSubmit={submit}>
        <input aria-label="Identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Identifier" />
        <input aria-label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" />
        <button type="submit">Register</button>
      </form>
      {error && <p className="error">{error}</p>}
      <button className="link-button" onClick={onBack}>Back to sign in</button>
    </main>
  );
}
