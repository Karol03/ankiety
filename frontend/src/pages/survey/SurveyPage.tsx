import { useEffect, useState } from "react";
import QuestionField from "../../components/survey/QuestionField";
import SurveyStatus from "../../components/survey/SurveyStatus";
import { getPage, progress, submitPage } from "../../services/surveyClient";
import type { Progress, SurveyPage as Page } from "../../types/api";
import { isMissing, numberRangeError, numberUnits } from "../../components/survey/responseFormats";
import { pl } from "../../i18n/pl";

export default function SurveyPage({ initial }: { initial: Progress }) {
  const [destination, setDestination] = useState(initial);
  const [page, setPage] = useState<Page | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (destination.page_id) getPage(destination.page_id).then(setPage).catch((e) => setError(e.message));
  }, [destination.page_id]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!page || locked) return;
    setError("");
    try {
      const requiredMissing = page.questions.find((q) => q.required && isMissing(answers[q.id]));
      if (requiredMissing) throw new Error(`${pl.survey.responseRequired}${requiredMissing.prompt}`);
      for (const q of page.questions) {
        const answer = answers[q.id];
        const amount = answer && typeof answer === "object" ? (answer as { value: number }).value : answer;
        const unit = answer && typeof answer === "object" ? (answer as { unit: string }).unit : numberUnits(q.response_format)[0] ?? "";
        const rangeError = numberRangeError(q.response_format, amount, unit);
        if (rangeError) throw new Error(`${q.prompt}: ${rangeError}`);
      }
      setLocked(true);
      const result = await submitPage(page.id, page.revision, answers);
      setDestination(
        result.next.kind === "completed"
          ? { status: "completed", total_pages: destination.total_pages }
          : { ...destination, status: "in_progress", page_id: result.next.page_id ?? undefined },
      );
      setAnswers({});
      setPage(null);
      setLocked(false);
    } catch (e) {
      setLocked(false);
      setError((e as Error).message);
    }
  }

  if (destination.status === "completed") return (
    <main className="card state-card">
      <span className="eyebrow">{pl.survey.completeEyebrow}</span>
      <h1>{pl.survey.complete}</h1>
      <SurveyStatus message={pl.survey.surveyComplete} />
    </main>
  );
  if (!page) return (
    <main className="card state-card">
      {error ? <p className="message error" role="alert">{error}</p> : <p className="message">{pl.common.loading} ankiety</p>}
    </main>
  );
  return (
    <main className="card survey-card">
      <div className="page-intro">
        <span className="eyebrow">{pl.survey.guestQuestionnaire}</span>
        <p className="caption">{pl.survey.page} {page.position} z {destination.total_pages}</p>
        <h1>{page.title}</h1>
      </div>
      <form noValidate onSubmit={submit}>
        {page.questions.map((question) => (
          <QuestionField key={question.id} question={question} value={answers[question.id]} onChange={(value) => setAnswers({ ...answers, [question.id]: value })} />
        ))}
        <button className="button button-primary" disabled={locked} type="submit">{locked ? pl.survey.saving : pl.survey.submitAndContinue}</button>
      </form>
      {error && <p className="message error" role="alert">{error}</p>}
    </main>
  );
}
