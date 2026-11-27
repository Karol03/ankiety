import { useEffect, useState } from "react";
import { apiBlob } from "../../services/apiClient";
import { createPresentation, getStatistics, refreshStatistics } from "../../services/adminClient";
import type { StatisticsSnapshot } from "../../types/api";

export default function AdminStatisticsPage() {
  const [snapshot, setSnapshot] = useState<StatisticsSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    getStatistics()
      .then((nextSnapshot) => {
        setSnapshot(nextSnapshot);
      }).catch((e) => setError(e.message));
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

  return <section className="card admin-statistics">
    <div className="section-heading"><div><p className="eyebrow">Przegląd wydarzenia</p><h2>Statystyki</h2></div>
      <div className="button-row"><button className="button button-secondary" disabled={busy} onClick={refresh}>Odśwież</button><button className="button" disabled={busy || snapshot?.state !== "ready"} onClick={exportPdf}>Pobierz PDF</button></div>
    </div>
    {snapshot?.state === "empty" && <p className="status">Brak odpowiedzi. Odśwież po przesłaniu odpowiedzi.</p>}
    {snapshot?.state === "unavailable" && <p className="error">Statystyki są tymczasowo niedostępne. Odśwież bez zastępowania bieżącego widoku.</p>}
    {snapshot?.state === "failed" && <p className="error">Nie udało się obliczyć statystyk. Spróbuj ponownie.</p>}
    {snapshot?.state === "ready" && <><div className="metrics-grid">{Object.entries({
      Zaproszeni: snapshot.headline.invited_count, Odpowiedzi: snapshot.headline.submission_count,
      Ukończone: snapshot.headline.completed_count, Nieukończone: snapshot.headline.incomplete_count,
      "Wskaźnik ukończenia": snapshot.headline.completion_rate == null ? "Niedostępny" : `${(snapshot.headline.completion_rate * 100).toFixed(1)}%`,
    }).map(([label, value]) => <div className="metric-card" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      {snapshot.question_summaries.map((summary) => <article className="summary-card" key={summary.question_id}><p className="eyebrow">{summary.kind}</p><h3>{summary.prompt}</h3><p>{summary.response_count} odpowiedzi · {summary.missing_count} braków</p>{summary.distribution && <pre>{JSON.stringify(summary.distribution, null, 2)}</pre>}{summary.numeric && <p>Min. {summary.numeric.minimum ?? "—"} · Maks. {summary.numeric.maximum ?? "—"} · Średnia {summary.numeric.average?.toFixed(2) ?? "—"} {summary.unit ?? ""}</p>}{summary.by_unit && Object.entries(summary.by_unit).map(([unit, stats]) => <p key={unit}>{unit}: {stats.count} odpowiedzi · Min. {stats.minimum ?? "—"} · Maks. {stats.maximum ?? "—"} · Średnia {stats.average?.toFixed(2) ?? "—"} {unit}</p>)}{summary.text && <p>{summary.text.count} odpowiedzi tekstowych</p>}</article>)}</>}
    {snapshot?.headline.event_context && <p className="caption">{snapshot.headline.event_context} · odświeżono {snapshot.extracted_at ?? "jeszcze nie"}</p>}
    {message && <p className="status">{message}</p>}{error && <p className="error">{error}</p>}
  </section>;
}
