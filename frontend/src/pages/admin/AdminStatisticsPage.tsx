import { useEffect, useState } from "react";
import { apiBlob } from "../../services/apiClient";
import { createPresentation, getStatistics, refreshStatistics } from "../../services/adminClient";
import type { StatisticsSnapshot } from "../../types/api";
import QuestionStatistics from "../../components/admin/statistics/QuestionStatistics";

export default function AdminStatisticsPage() {
  const [snapshot, setSnapshot] = useState<StatisticsSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    // Recalculate on open so the page always reflects current answers; fall
    // back to the last saved snapshot if that is not possible.
    refreshStatistics()
      .catch(() => getStatistics())
      .then(setSnapshot)
      .catch((e) => setError(e.message));
  }, []);

  async function refresh() {
    setBusy(true); setError(""); setMessage("");
    try { setSnapshot(await refreshStatistics()); setMessage("Statystyki zostały odświeżone."); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function exportPdf() {
    if (!snapshot?.id || snapshot.state !== "ready") { setError("Odśwież dostępne statystyki przed eksportem."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await createPresentation(snapshot.id);
      const blob = await apiBlob(result.download_url!.replace("/api", ""));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = "statistics-presentation.pdf"; link.click();
      URL.revokeObjectURL(url); setMessage("Prezentacja została pobrana.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const headline = snapshot?.headline;
  const summaries = snapshot?.question_summaries ?? [];

  return <section className="card admin-statistics">
    <div className="section-heading">
      <div>
        <p className="eyebrow">Przegląd wydarzenia</p>
        <h2>Statystyki</h2>
        {headline?.submission_count != null && <p className="stats-headline">
          Uczestnicy: {headline.invited_count ?? 0} · Przesłane odpowiedzi: {headline.submission_count} · Ukończone: {headline.completed_count ?? 0} · Nieukończone: {headline.incomplete_count ?? 0}
        </p>}
      </div>
      <div className="button-row">
        <button className="button button-secondary" disabled={busy} onClick={refresh}>Odśwież</button>
        <button className="button button-primary" disabled={busy || snapshot?.state !== "ready"} onClick={exportPdf}>Pobierz PDF</button>
      </div>
    </div>
    {message && <p className="status">{message}</p>}{error && <p className="error">{error}</p>}
    {snapshot?.state === "empty" && <p className="status">Brak odpowiedzi. Odśwież po przesłaniu odpowiedzi.</p>}
    {snapshot?.state === "unavailable" && <p className="error">Statystyki są tymczasowo niedostępne. Odśwież bez zastępowania bieżącego widoku.</p>}
    {snapshot?.state === "failed" && <p className="error">Nie udało się obliczyć statystyk. Spróbuj ponownie.</p>}
    {summaries.length > 0 && <div className="stats-questions">
      {summaries.map((summary, index) => <QuestionStatistics key={summary.question_id} summary={summary} number={index + 1} />)}
    </div>}
  </section>;
}
