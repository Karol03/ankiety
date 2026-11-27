/** Vertical frequency bar chart: one bar per answer option, height = count. */
export default function FrequencyChart({ distribution, label }: { distribution: Record<string, number>; label: string }) {
  const entries = Object.entries(distribution);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  const maximum = Math.max(1, ...entries.map(([, count]) => count));
  const share = (count: number) => (total ? `${Math.round((count / total) * 100)}%` : "0%");

  return (
    <figure className="frequency-chart">
      <div
        className="frequency-chart-plot"
        role="img"
        aria-label={`${label}: ${entries.map(([option, count]) => `${option} – ${count}`).join(", ")}`}
        style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(32px, 1fr))` }}
      >
        {entries.map(([option, count]) => (
          <div className="frequency-chart-column" key={option} title={`${option}: ${count} (${share(count)})`}>
            <span className="frequency-chart-value">{count}</span>
            <span className="frequency-chart-bar" style={{ height: `${(count / maximum) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="frequency-chart-labels" style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(32px, 1fr))` }} aria-hidden="true">
        {entries.map(([option]) => <span key={option}>{option}</span>)}
      </div>
      <table className="visually-hidden" aria-label={label}>
        <thead><tr><th scope="col">Odpowiedź</th><th scope="col">Liczba</th></tr></thead>
        <tbody>{entries.map(([option, count]) => <tr key={option}><td>{option}</td><td>{count}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
