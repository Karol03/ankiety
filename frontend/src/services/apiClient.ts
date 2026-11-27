const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "/api";

export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}

const polishFallbacks: Record<string, string> = {
  authentication_required: "Uwierzytelnienie jest wymagane",
  forbidden: "Brak uprawnień do wykonania tej czynności",
  not_found: "Nie znaleziono",
  database_unavailable: "Baza danych jest zajęta lub niedostępna. Spróbuj ponownie",
  request_error: "Żądanie nie powiodło się",
  invalid_credentials: "Nie możemy potwierdzić twojej tożsamości (invalid_credentials).",
  login_rate_limited: "Nie możemy potwierdzić twojej tożsamości (login_rate_limited).",
};

export function csrfCookieName(path: string): "survey_auth_csrf" | "survey_csrf" {
  return path.startsWith("/auth/register") || path.startsWith("/auth/login")
    ? "survey_auth_csrf"
    : "survey_csrf";
}

function csrfToken(cookieName: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${cookieName}=`))
    ?.split("=").slice(1).join("=");
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  const token = csrfToken(csrfCookieName(path));
  if (token) headers.set("X-CSRF-Token", token);
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiRequestError(
      polishFallbacks[body.code] ?? body.message ?? body.detail ?? "Żądanie nie powiodło się",
      response.status,
      body.code,
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function apiBlob(path: string): Promise<Blob> {
  const response = await fetch(`${baseUrl}${path}`, { credentials: "include" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiRequestError(
      polishFallbacks[body.code] ?? body.message ?? body.detail ?? "Pobieranie danych nie powiodło się",
      response.status,
      body.code,
    );
  }
  return response.blob();
}
