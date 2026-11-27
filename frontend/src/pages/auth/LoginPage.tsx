import { useState } from "react";

export default function LoginPage({
  onLogin,
  onRegister,
}: {
  onLogin: (identifier: string, password: string) => Promise<void>;
  onRegister: () => void;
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
    <main className="card">
      <h1>Sign in</h1>
      <form onSubmit={submit}>
        <input aria-label="Identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Identifier" />
        <input aria-label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
        <button type="submit">Sign in</button>
      </form>
      {error && <p className="error">{error}</p>}
      <button className="link-button" onClick={onRegister}>Create an account</button>
    </main>
  );
}
