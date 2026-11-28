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
