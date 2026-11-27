import { useEffect, useRef, useState } from "react";
import ParticipantList from "../../components/admin/ParticipantList";
import RemoveParticipantDialog from "../../components/admin/RemoveParticipantDialog";
import { getParticipants, removeParticipant } from "../../services/adminClient";
import { ApiRequestError } from "../../services/apiClient";
import type { Participant } from "../../types/api";
import AdminParticipantProfilePage from "./AdminParticipantProfilePage";

export default function AdminParticipantsPage() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [selected, setSelected] = useState<Participant | null>(null);
  const [removing, setRemoving] = useState<Participant | null>(null);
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
        setError(reason instanceof Error ? reason.message : "Participants are unavailable.");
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
      const result = await removeParticipant(removing.id);
      setNotice(result.status === "already_removed" ? "This participant was already removed." : "Participant and responses removed.");
      setRemoving(null);
      setSelected(null);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Removal failed; please retry.");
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
        <div><p className="eyebrow">Guest register</p><h2>Participants</h2></div>
        <button className="button button-secondary" onClick={() => void load()} disabled={loading}>Refresh</button>
      </div>
      {notice && <p className="admin-state state-success" role="status">{notice}</p>}
      {error && <p className="admin-state state-error" role="alert">{error}</p>}
      {unavailable ? <p className="admin-state state-error" role="alert">Participant data is temporarily unavailable. Please retry.</p> : loading ? <p className="admin-state">Loading participants…</p> : participants.length === 0 ? <p className="admin-state">No active participants are currently available.</p> : (
        <ParticipantList participants={participants} onProfile={setSelected} onRemove={setRemoving} />
      )}
      {removing && <RemoveParticipantDialog participant={removing} busy={busy} onCancel={() => setRemoving(null)} onConfirm={() => void confirmRemoval()} />}
    </section>
  );
}
