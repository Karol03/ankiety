import { useEffect, useState } from "react";
import ParticipantProfile from "../../components/admin/ParticipantProfile";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import { clearParticipantAnswers, getParticipantProfile } from "../../services/adminClient";
import { ApiRequestError } from "../../services/apiClient";
import type { Participant, ParticipantProfile as Profile } from "../../types/api";
import { pl } from "../../i18n/pl";

type Clearing = { kind: "all" } | { kind: "one"; questionId: string; prompt: string };

export default function AdminParticipantProfilePage({
  participant,
  onBack,
}: {
  participant: Participant;
  onBack: () => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [clearing, setClearing] = useState<Clearing | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    getParticipantProfile(participant.id)
      .then((value) => { if (active) setProfile(value); })
      .catch((reason: Error) => {
        if (!active) return;
        if (reason instanceof ApiRequestError && reason.status === 503) setUnavailable(true);
        else setError(reason.message);
      });
    return () => { active = false; };
  }, [participant.id, reload]);

  async function confirmClear() {
    if (!clearing) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await clearParticipantAnswers(participant.id, clearing.kind === "one" ? clearing.questionId : undefined);
      setNotice(clearing.kind === "one"
        ? `Odpowiedź na „${clearing.prompt}” została wyczyszczona. Uczestnik odpowie na to pytanie ponownie.`
        : "Wszystkie odpowiedzi zostały wyczyszczone. Uczestnik wypełni ankietę od nowa.");
      setClearing(null);
      setReload((value) => value + 1);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const hasResponses = Boolean(profile?.responses.length);

  return (
    <section className="card participant-profile-page">
      <button className="button button-ghost" onClick={onBack}>← Wróć do uczestników</button>
      <div className="section-heading">
        <div>
          <p className="eyebrow">Profil uczestnika</p>
          <h2>{participant.identifier}</h2>
        </div>
        {hasResponses && <button className="button button-secondary" onClick={() => setClearing({ kind: "all" })}>
          Wyczyść wszystkie odpowiedzi
        </button>}
      </div>
      {notice && <p className="admin-state state-success" role="status">{notice}</p>}
      {unavailable ? <p className="admin-state state-error">{pl.state.unavailable}</p>
        : error && !profile ? <p className="admin-state state-error">{error}</p>
        : profile ? <>
          {error && <p className="admin-state state-error" role="alert">{error}</p>}
          <ParticipantProfile
            profile={profile}
            onClearAnswer={(response) => setClearing({ kind: "one", questionId: response.question_id, prompt: response.prompt })}
          />
        </>
        : <p className="admin-state">{pl.common.loading} profilu…</p>}
      {clearing && <ConfirmDialog
        eyebrow="Czyszczenie odpowiedzi"
        title={clearing.kind === "one" ? `Wyczyścić odpowiedź na „${clearing.prompt}”?` : "Wyczyścić wszystkie odpowiedzi?"}
        body={clearing.kind === "one"
          ? "Odpowiedź zostanie trwale usunięta. Przy następnym logowaniu uczestnik zobaczy tylko to pytanie."
          : "Wszystkie odpowiedzi zostaną trwale usunięte, a konto pozostanie. Uczestnik wypełni ankietę od nowa."}
        confirmLabel={clearing.kind === "one" ? "Wyczyść odpowiedź" : "Wyczyść odpowiedzi"}
        busyLabel="Czyszczenie…"
        busy={busy}
        onCancel={() => setClearing(null)}
        onConfirm={() => void confirmClear()}
      />}
    </section>
  );
}
