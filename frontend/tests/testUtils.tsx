import { expect } from "vitest";

export function expectNoPasswordRecoveryRoute(routes: string[]) {
  expect(routes).not.toContain("/auth/recover");
}

export function expectServerSelectedPage(progress: { page_id?: string; status?: string }) {
  expect(progress.page_id).toBeTruthy();
}
