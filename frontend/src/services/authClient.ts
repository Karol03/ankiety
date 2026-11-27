import { api } from "./apiClient";
import type { AuthState, Account, RegistrationStatus } from "../types/api";

export function ensureAuthCsrf() {
  return api<{ csrf_token: string }>("/auth/csrf");
}

export function register(name: string, identifier: string, password: string) {
  return ensureAuthCsrf().then(() => api<Account>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, identifier, password }),
  }));
}

export function login(identifier: string, password: string) {
  return ensureAuthCsrf().then(() => api<AuthState>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  }));
}

export function me() {
  return api<AuthState>("/auth/me");
}

export function logout() {
  return api<void>("/auth/logout", { method: "POST" });
}

export function getRegistrationStatus() {
  return api<RegistrationStatus>("/auth/registration-status");
}
