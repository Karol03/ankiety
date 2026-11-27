import type { components } from "../../../shared/generated-api-types";

export type Account = components["schemas"]["AccountResponse"] & {
  role: "participant" | "administrator";
};
export type Progress = components["schemas"]["ProgressResponse"] & {
  status: "in_progress" | "completed";
};
export type ResponseFormat = components["schemas"]["QuestionResponse"]["response_format"];
export type Question = components["schemas"]["QuestionResponse"];
export type SurveyPage = components["schemas"]["SurveyPageResponse"];
export type NextDestination = components["schemas"]["NextDestination"];
export type AuthState = components["schemas"]["AuthResponse"] & {
  account: Account;
  next: Progress;
};
export type PageSubmission = components["schemas"]["PageSubmissionResponse"];
export type AdminPage = components["schemas"]["AdminPageResponse"];
