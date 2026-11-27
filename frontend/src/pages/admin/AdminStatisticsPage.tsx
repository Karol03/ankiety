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
    try { setSnapshot(await refreshStatistics()); setMessage("Statistics refreshed."); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function exportPdf() {
    if (!snapshot?.id || snapshot.state !== "ready") { setError("Refresh available statistics before exporting."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await createPresentation(snapshot.id);
      const blob = await apiBlob(result.download_url!.replace("/api", ""));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = "statistics-presentation.pdf"; link.click();
      URL.revokeObjectURL(url); setMessage("Presentation downloaded.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  return <section className="card admin-statistics">
    <div className="section-heading"><div><p className="eyebrow">Event overview</p><h2>Statistics</h2></div>
      <div className="button-row"><button className="button button-secondary" disabled={busy} onClick={refresh}>Refresh</button><button className="button" disabled={busy || snapshot?.state !== "ready"} onClick={exportPdf}>Extract PDF</button></div>
    </div>
    {snapshot?.state === "empty" && <p className="status">No responses are available yet. Refresh after submissions exist.</p>}
    {snapshot?.state === "unavailable" && <p className="error">Statistics are temporarily unavailable. Retry the refresh without replacing the current view.</p>}
    {snapshot?.state === "failed" && <p className="error">Statistics could not be calculated. Retry the refresh.</p>}
    {snapshot?.state === "ready" && <><div className="metrics-grid">{Object.entries({
      Invited: snapshot.headline.invited_count, Submissions: snapshot.headline.submission_count,
      Completed: snapshot.headline.completed_count, Incomplete: snapshot.headline.incomplete_count,
      "Completion rate": snapshot.headline.completion_rate == null ? "Unavailable" : `${(snapshot.headline.completion_rate * 100).toFixed(1)}%`,
    }).map(([label, value]) => <div className="metric-card" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      {snapshot.question_summaries.map((summary) => <article className="summary-card" key={summary.question_id}><p className="eyebrow">{summary.kind}</p><h3>{summary.prompt}</h3><p>{summary.response_count} responses · {summary.missing_count} missing</p>{summary.distribution && <pre>{JSON.stringify(summary.distribution, null, 2)}</pre>}{summary.numeric && <p>Min {summary.numeric.minimum ?? "—"} · Max {summary.numeric.maximum ?? "—"} · Average {summary.numeric.average?.toFixed(2) ?? "—"} {summary.unit ?? ""}</p>}{summary.by_unit && Object.entries(summary.by_unit).map(([unit, stats]) => <p key={unit}>{unit}: {stats.count} responses · Min {stats.minimum ?? "—"} · Max {stats.maximum ?? "—"} · Average {stats.average?.toFixed(2) ?? "—"} {unit}</p>)}{summary.text && <p>{summary.text.count} text responses</p>}</article>)}</>}
    {snapshot?.headline.event_context && <p className="caption">{snapshot.headline.event_context} · refreshed {snapshot.extracted_at ?? "not yet"}</p>}
    {message && <p className="status">{message}</p>}{error && <p className="error">{error}</p>}
  </section>;
}
