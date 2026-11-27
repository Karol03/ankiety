import type { QuestionSummary } from "../../../types/api";
import FrequencyChart from "./FrequencyChart";
import { useCollapsible } from "./Collapsible";

const KIND_LABELS: Record<string, string> = {
  text: "Tekst",
  number: "Liczba",
  scale: "Skala",
  choice: "Wybór",
  "list-choose": "Lista wyboru",
};

const formatNumber = (value: number | null | undefined) =>
  value == null ? "—" : String(value);

function ListChooseTable({ distribution }: { distribution: Record<string, number> }) {
  const rows = Object.entries(distribution).filter(([, count]) => count > 0);
  const { visible, toggle } = useCollapsible(rows);
  if (!rows.length) return null;
  return <>
    <table className="stats-table">
      <thead><tr><th scope="col">Odpowiedź</th><th scope="col" className="stats-table-count">Liczba wyborów</th></tr></thead>
      <tbody>{visible.map(([option, count]) => <tr key={option}><td>{option}</td><td className="stats-table-count">{count}</td></tr>)}</tbody>
    </table>
    {toggle}
  </>;
}

function TextResponses({ responses }: { responses: string[] }) {
  const { visible, toggle } = useCollapsible(responses);
  return <>
    <ol className="stats-text-list">{visible.map((response, index) => <li key={index}>{response}</li>)}</ol>
    {toggle}
  </>;
}

function NumberValues({ summary }: { summary: QuestionSummary }) {
  const values = summary.values ?? [];
  return <>
    <ul className="stats-number-list" aria-label="Wpisane liczby">
      {values.map((entry, index) => <li key={index}>{entry.value}{entry.unit ? ` ${entry.unit}` : ""}</li>)}
    </ul>
    {summary.numeric && summary.numeric.count > 0 && <p className="stats-aggregate">
      Min. {formatNumber(summary.numeric.minimum)} · Maks. {formatNumber(summary.numeric.maximum)} · Średnia {summary.numeric.average?.toFixed(2) ?? "—"} {summary.unit ?? ""}
    </p>}
    {summary.by_unit && Object.entries(summary.by_unit).filter(([, stats]) => stats.count > 0).map(([unit, stats]) => <p className="stats-aggregate" key={unit}>
      {unit}: {stats.count} odpowiedzi · Min. {formatNumber(stats.minimum)} · Maks. {formatNumber(stats.maximum)} · Średnia {stats.average?.toFixed(2) ?? "—"} {unit}
    </p>)}
  </>;
}

export default function QuestionStatistics({ summary, number }: { summary: QuestionSummary; number: number }) {
  const answered = summary.response_count > 0;
  let body = null;
  if (answered) {
    if ((summary.kind === "scale" || summary.kind === "choice") && summary.distribution) {
      body = <FrequencyChart distribution={summary.distribution} label={summary.prompt} />;
    } else if (summary.kind === "list-choose" && summary.distribution) {
      body = <ListChooseTable distribution={summary.distribution} />;
    } else if (summary.kind === "number") {
      body = <NumberValues summary={summary} />;
    } else if (summary.kind === "text") {
      body = <TextResponses responses={summary.responses ?? []} />;
    }
  }
  return (
    <article className="stats-question">
      <header className="stats-question-header">
        <span className="stats-question-number">{number}</span>
        <div>
          <p className="eyebrow">{KIND_LABELS[summary.kind] ?? summary.kind}</p>
          <h3>{summary.prompt}</h3>
          <p className="stats-question-meta">Odpowiedzi: {summary.response_count} · Braki: {summary.missing_count}</p>
        </div>
      </header>
      {body ?? <p className="admin-state">Brak odpowiedzi na to pytanie.</p>}
    </article>
  );
}
