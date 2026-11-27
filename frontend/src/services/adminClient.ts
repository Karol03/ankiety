import { api } from "./apiClient";
import type {
  ParticipantList,
  ParticipantProfile,
  ParticipantRemoval,
  PresentationResult,
  RegistrationAdminState,
  RegistrationUpdate,
  ResponseScriptRemoved,
  ResponseScriptSaved,
  StatisticsConfiguration,
  StatisticsSnapshot,
} from "../types/api";

export function getStatisticsConfiguration() {
  return api<StatisticsConfiguration>("/admin/statistics/configuration");
}

export function saveStatisticsConfiguration(
  configuration: Pick<StatisticsConfiguration, "selected_question_ids" | "compilation_rules" | "revision">,
) {
  return api<StatisticsConfiguration>("/admin/statistics/configuration", {
    method: "PUT",
    body: JSON.stringify(configuration),
  });
}

export function getStatistics() {
  return api<StatisticsSnapshot>("/admin/statistics");
}

export function refreshStatistics() {
  return api<StatisticsSnapshot>("/admin/statistics/refresh", { method: "POST" });
}

export function createPresentation(snapshotId: string) {
  return api<PresentationResult>("/admin/statistics/present", {
    method: "POST",
    body: JSON.stringify({ snapshot_id: snapshotId }),
  });
}

export function getParticipants() {
  return api<ParticipantList>("/admin/participants");
}

export function getParticipantProfile(participantId: string) {
  return api<ParticipantProfile>(`/admin/participants/${encodeURIComponent(participantId)}`);
}

export function removeParticipant(participantId: string) {
  return api<ParticipantRemoval>(`/admin/participants/${encodeURIComponent(participantId)}`, {
    method: "DELETE",
  });
}

export function saveResponseScript(responseId: string, content: string) {
  return api<ResponseScriptSaved>(`/admin/responses/${encodeURIComponent(responseId)}/script`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });
}

export function removeResponseScript(responseId: string) {
  return api<ResponseScriptRemoved>(`/admin/responses/${encodeURIComponent(responseId)}/script`, {
    method: "DELETE",
  });
}

export function getRegistration() {
  return api<RegistrationAdminState>("/admin/registration");
}

export function updateRegistration(update: RegistrationUpdate) {
  return api<RegistrationAdminState>("/admin/registration", {
    method: "PUT",
    body: JSON.stringify(update),
  });
}
