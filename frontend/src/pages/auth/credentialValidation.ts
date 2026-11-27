import { pl } from "../../i18n/pl";

export const NAME_PATTERN = /^\p{L}+$/u;
// Keep in sync with _EMAIL in backend/app/services/credential_validation.py.
export const EMAIL_PATTERN =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
export const MAX_EMAIL_LENGTH = 254;

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(trimmed);
}

export function registrationError(name: string, email: string): string | null {
  if (!NAME_PATTERN.test(name.trim())) return pl.auth.invalidName;
  if (!isValidEmail(email)) return pl.auth.invalidEmail;
  return null;
}
