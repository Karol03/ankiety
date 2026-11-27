import { api } from "./apiClient";
import type { PageSubmission, Progress, SurveyPage } from "../types/api";

export function progress() {
  return api<Progress>("/survey/progress");
}

export function getPage(pageId: string) {
  return api<SurveyPage>(`/survey/pages/${pageId}`);
}

export function submitPage(pageId: string, pageRevision: number, responses: Record<string, unknown>) {
  return api<PageSubmission>(`/survey/pages/${pageId}/submissions`, {
    method: "POST",
    body: JSON.stringify({
      page_revision: pageRevision,
      idempotency_key: crypto.randomUUID(),
      responses: Object.entries(responses).map(([question_id, value]) => ({ question_id, value })),
    }),
  });
}
