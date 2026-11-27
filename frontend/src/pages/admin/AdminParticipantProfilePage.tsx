import { useEffect, useState } from "react";
import ParticipantProfile from "../../components/admin/ParticipantProfile";
import { getParticipantProfile } from "../../services/adminClient";
import { ApiRequestError } from "../../services/apiClient";
import type { Participant, ParticipantProfile as Profile } from "../../types/api";
import { pl } from "../../i18n/pl";

export default function AdminParticipantProfilePage({
  participant,
  onBack,
}: {
  participant: Participant;
  onBack: () => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    setProfile(null);
    setError("");
    getParticipantProfile(participant.id)
      .then((value) => { if (active) setProfile(value); })
      .catch((reason: Error) => {
        if (!active) return;
        if (reason instanceof ApiRequestError && reason.status === 503) setUnavailable(true);
        else setError(reason.message);
      });
    return () => { active = false; };
  }, [participant.id]);

  return (
    <section className="card participant-profile-page">
      <button className="button button-ghost" onClick={onBack}>← Wróć do uczestników</button>
      <p className="eyebrow">Profil uczestnika</p>
      <h2>{participant.identifier}</h2>
      {unavailable ? <p className="admin-state state-error">{pl.state.unavailable}</p> : error ? <p className="admin-state state-error">{error}</p> : profile ? <ParticipantProfile profile={profile} /> : <p className="admin-state">{pl.common.loading} profilu…</p>}
    </section>
  );
}
