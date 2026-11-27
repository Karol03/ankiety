import { useState } from "react";
import { removeResponseScript, saveResponseScript } from "../../services/adminClient";
import type { ResponseScript } from "../../types/api";

export const MAX_SCRIPT_LENGTH = 5000;

export function scriptDraftError(draft: string): string | null {
  if (!draft.trim()) return "Skrypt nie może być pusty.";
  if (draft.length > MAX_SCRIPT_LENGTH) return "Skrypt może mieć najwyżej 5000 znaków.";
  return null;
}

export function ScriptView({ script }: { script: ResponseScript }) {
  return (
    <pre className="response-script">
      <code>{script.content}</code>
    </pre>
  );
}

export default function ResponseScriptEditor({
  responseId,
  script,
  onChange,
}: {
  responseId: string;
  script: ResponseScript | null;
  onChange: (script: ResponseScript | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(script?.content ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  async function save() {
    const invalid = scriptDraftError(draft);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const saved = await saveResponseScript(responseId, draft);
      onChange({ content: saved.content, updated_at: saved.updated_at });
      setEditing(false);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await removeResponseScript(responseId);
      onChange(null);
      setDraft("");
      setConfirmingRemove(false);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (editing || !script) {
    return (
      <div className="response-script-editor">
        <label>
          Skrypt
          <textarea
            value={draft}
            rows={8}
            spellCheck={false}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <p className="admin-state">{draft.length} / {MAX_SCRIPT_LENGTH}</p>
        {error ? <p className="admin-state state-error" role="alert">{error}</p> : null}
        <button className="button" disabled={busy} onClick={save}>Zapisz</button>
        {script ? (
          <button className="button button-ghost" disabled={busy} onClick={() => { setEditing(false); setDraft(script.content); setError(""); }}>
            Anuluj
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="response-script-editor">
      <ScriptView script={script} />
      {error ? <p className="admin-state state-error" role="alert">{error}</p> : null}
      {confirmingRemove ? (
        <p>
          Usunąć ten skrypt?{" "}
          <button className="button" disabled={busy} onClick={remove}>Potwierdź usunięcie</button>{" "}
          <button className="button button-ghost" disabled={busy} onClick={() => setConfirmingRemove(false)}>Zachowaj</button>
        </p>
      ) : (
        <p>
          <button className="button button-ghost" onClick={() => { setDraft(script.content); setEditing(true); }}>Edytuj</button>{" "}
          <button className="button button-ghost" onClick={() => setConfirmingRemove(true)}>Usuń</button>
        </p>
      )}
    </div>
  );
}
