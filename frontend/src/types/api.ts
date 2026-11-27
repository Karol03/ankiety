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
export type AdminQuestion = {
  id: string;
  page_id: string;
  position: number;
  prompt: string;
  response_format: AdminResponseFormat;
  required: boolean;
  revision: number;
};

export type AdminResponseFormat =
  | { kind: "text"; max_length: number }
  | { kind: "number"; unit?: string | null; units?: string[] | null; min?: number | null; max?: number | null }
  | { kind: "scale"; min: number; max: number; min_label?: string | null; max_label?: string | null }
  | { kind: "choice"; options: string[] }
  | { kind: "list-choose"; options: string[] };

export type StatisticsConfiguration = {
  id: string;
  event_key: string;
  selected_question_ids: string[];
  compilation_rules: Record<string, unknown>;
  revision: number;
  updated_at: string;
};

export type StatisticsSnapshot = {
  id: string | null;
  state: "ready" | "empty" | "unavailable" | "failed";
  dataset_as_of: string | null;
  extracted_at: string | null;
  headline: {
    invited_count?: number;
    submission_count?: number;
    completed_count?: number;
    incomplete_count?: number;
    completion_rate?: number | null;
    refresh_context?: string;
    event_context?: string;
  };
  question_summaries: Array<{
    question_id: string;
    question_revision: number;
    prompt: string;
    kind: string;
    response_count: number;
    missing_count: number;
    distribution?: Record<string, number>;
    numeric?: { count: number; minimum: number | null; maximum: number | null; average: number | null };
    text?: { count: number; max_length: number };
    unit?: string | null;
    units?: string[];
    by_unit?: Record<string, { count: number; minimum: number | null; maximum: number | null; average: number | null }>;
  }>;
};

export type PresentationResult = {
  job_id: string;
  state: "ready" | "failed";
  download_url?: string;
  error?: string;
};

export type ParticipantQuestionProgress = {
  question_id: string;
  prompt: string;
  answered: boolean;
  question_revision: number;
  submitted_at?: string | null;
};

export type Participant = {
  id: string;
  identifier: string;
  status: "active" | "removed";
  answered_count: number;
  question_count: number;
  questions: ParticipantQuestionProgress[];
};

export type ParticipantList = {
  participants: Participant[];
  question_count: number;
  refreshed_at: string;
};

export type ResponseScript = { content: string; updated_at: string };
export type ResponseScriptSaved = { response_id: string; content: string; updated_at: string };
export type ResponseScriptRemoved = { response_id: string; removed: true };

export type ParticipantProfile = {
  id: string;
  identifier: string;
  status: "active" | "removed";
  responses: Array<{
    response_id: string;
    question_id: string;
    question_revision: number;
    prompt: string;
    response: unknown;
    submitted_at: string;
    script: ResponseScript | null;
  }>;
};

export type ParticipantRemoval = {
  id: string;
  status: "removed" | "already_removed";
  deleted_response_count: number;
};

export type RegistrationAdminState = { enabled: boolean; open: boolean; open_until: string | null };
export type RegistrationUpdate = { enabled: boolean; duration_minutes?: number | null };
export type RegistrationStatus = { open: boolean; open_until: string | null; message: string | null };
