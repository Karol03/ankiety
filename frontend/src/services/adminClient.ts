import { api } from "./apiClient";
import type {
  ParticipantList,
  ParticipantProfile,
  ParticipantRemoval,
  PresentationResult,
  RegistrationAdminState,
  RegistrationUpdate,
  StatisticsSnapshot,
} from "../types/api";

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

export function getRegistration() {
  return api<RegistrationAdminState>("/admin/registration");
}

export function updateRegistration(update: RegistrationUpdate) {
  return api<RegistrationAdminState>("/admin/registration", {
    method: "PUT",
    body: JSON.stringify(update),
  });
}
