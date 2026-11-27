import { useEffect, useRef, useState } from "react";
import ParticipantList from "../../components/admin/ParticipantList";
import RemoveParticipantDialog from "../../components/admin/RemoveParticipantDialog";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import { clearParticipantAnswers, getParticipants, removeParticipant } from "../../services/adminClient";
import { ApiRequestError } from "../../services/apiClient";
import type { Participant } from "../../types/api";
import AdminParticipantProfilePage from "./AdminParticipantProfilePage";
import { pl } from "../../i18n/pl";

export default function AdminParticipantsPage() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [selected, setSelected] = useState<Participant | null>(null);
  const [removing, setRemoving] = useState<Participant | null>(null);
  const [clearing, setClearing] = useState<Participant | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const requestId = useRef(0);

  async function load() {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError("");
    setUnavailable(false);
    try {
      const result = await getParticipants();
      if (currentRequest === requestId.current) setParticipants(result.participants);
    } catch (reason) {
      if (currentRequest !== requestId.current) return;
      if (reason instanceof ApiRequestError && reason.status === 503) {
        setUnavailable(true);
      } else {
        setError(reason instanceof Error ? reason.message : "Uczestnicy są niedostępni.");
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function confirmRemoval() {
    if (!removing) return;
    setBusy(true);
    try {
      await removeParticipant(removing.id);
      setNotice("Uczestnik i jego odpowiedzi zostały usunięte. Adres e-mail można zarejestrować ponownie.");
      setRemoving(null);
      setSelected(null);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Usuwanie nie powiodło się. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmClear() {
    if (!clearing) return;
    setBusy(true);
    try {
      await clearParticipantAnswers(clearing.id);
      setNotice(`Odpowiedzi uczestnika ${clearing.identifier} zostały wyczyszczone. Przy następnym logowaniu zacznie ankietę od nowa.`);
      setClearing(null);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Czyszczenie nie powiodło się. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  if (selected) {
    return <AdminParticipantProfilePage participant={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <section className="card participant-admin">
      <div className="section-heading">
        <div><p className="eyebrow">{pl.admin.guestRegister}</p><h2>{pl.admin.participants}</h2></div>
        <button className="button button-secondary" onClick={() => void load()} disabled={loading}>{pl.common.refresh}</button>
      </div>
      {notice && <p className="admin-state state-success" role="status">{notice}</p>}
      {error && <p className="admin-state state-error" role="alert">{error}</p>}
      {unavailable ? <p className="admin-state state-error" role="alert">{pl.state.unavailable}</p> : loading ? <p className="admin-state">{pl.common.loading} uczestników…</p> : participants.length === 0 ? <p className="admin-state">Brak aktywnych uczestników.</p> : (
        <ParticipantList participants={participants} onProfile={setSelected} onClear={setClearing} onRemove={setRemoving} />
      )}
      {clearing && <ConfirmDialog
        eyebrow="Czyszczenie odpowiedzi"
        title={`Wyczyścić wszystkie odpowiedzi ${clearing.identifier}?`}
        body="Odpowiedzi zostaną trwale usunięte, a konto pozostanie. Uczestnik przy następnym logowaniu wypełni ankietę od nowa."
        confirmLabel="Wyczyść odpowiedzi"
        busyLabel="Czyszczenie…"
        busy={busy}
        onCancel={() => setClearing(null)}
        onConfirm={() => void confirmClear()}
      />}
      {removing && <RemoveParticipantDialog participant={removing} busy={busy} onCancel={() => setRemoving(null)} onConfirm={() => void confirmRemoval()} />}
    </section>
  );
}
