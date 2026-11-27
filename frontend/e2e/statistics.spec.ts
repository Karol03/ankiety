import { test, expect } from "@playwright/test";

async function mockAdmin(page: import("@playwright/test").Page) {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/statistics/configuration", (route) => route.fulfill({
    json: { id: "config", event_key: "current", selected_question_ids: ["q1"], compilation_rules: {}, revision: 1, updated_at: "now" },
  }));
  await page.route("**/api/admin/statistics", (route) => route.fulfill({
    json: { id: "snapshot", state: "ready", dataset_as_of: "now", extracted_at: "now", headline: { event_context: "Current event", invited_count: 2, submission_count: 2, completed_count: 1, incomplete_count: 1, completion_rate: 0.5 }, question_summaries: [{ question_id: "q1", question_revision: 1, prompt: "Would you attend?", kind: "choice", response_count: 2, missing_count: 0, distribution: { Yes: 1, No: 1 } }] },
  }));
}

test("administrator can review statistics in the panel", async ({ page }) => {
  await mockAdmin(page);
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statystyki" }).click();
  await expect(page.getByRole("heading", { name: "Statystyki" })).toBeVisible();
  await expect(page.getByText("Nieukończone")).toBeVisible();
  await expect(page.getByText("Would you attend?")).toBeVisible();
});

test("participant cannot see the administrator panel", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "guest", identifier: "guest@example.test", role: "participant" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.goto("/panel");
  await expect(page.getByText("Panel administracyjny")).not.toBeVisible();
});

test("administrator can refresh statistics and see empty state", async ({ page }) => {
  await mockAdmin(page);
  await page.route("**/api/admin/statistics/refresh", (route) => route.fulfill({
    json: { id: null, state: "empty", dataset_as_of: null, extracted_at: null, headline: { event_context: "Current event" }, question_summaries: [] },
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statystyki" }).click();
  await page.getByRole("button", { name: "Odśwież" }).click();
  await expect(page.getByText("Brak odpowiedzi. Odśwież po przesłaniu odpowiedzi.")).toBeVisible();
  await expect(page.getByText("Statystyki zostały odświeżone.")).toBeVisible();
});

test("administrator sees a retryable statistics error", async ({ page }) => {
  await mockAdmin(page);
  await page.route("**/api/admin/statistics/refresh", (route) => route.fulfill({
    status: 503, contentType: "application/json", body: JSON.stringify({ detail: "Statystyki są tymczasowo niedostępne. Odśwież bez zastępowania bieżącego widoku." }),
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statystyki" }).click();
  await page.getByRole("button", { name: "Odśwież" }).click();
  await expect(page.getByText("Statystyki są tymczasowo niedostępne. Odśwież bez zastępowania bieżącego widoku.")).toBeVisible();
});

test("administrator sees units and per-unit split in statistics", async ({ page }) => {
  await mockAdmin(page);
  await page.unroute("**/api/admin/statistics");
  await page.route("**/api/admin/statistics", (route) => route.fulfill({
    json: {
      id: "snapshot", state: "ready", dataset_as_of: "now", extracted_at: "now",
      headline: { event_context: "Current event", invited_count: 2, submission_count: 2, completed_count: 2, incomplete_count: 0, completion_rate: 1 },
      question_summaries: [
        { question_id: "q1", question_revision: 1, prompt: "Weight", kind: "number", response_count: 1, missing_count: 0, unit: "kg", numeric: { count: 1, minimum: 70, maximum: 70, average: 70 } },
        { question_id: "q2", question_revision: 1, prompt: "Time", kind: "number", response_count: 2, missing_count: 0, units: ["seconds", "minutes"], by_unit: { seconds: { count: 1, minimum: 30, maximum: 30, average: 30 }, minutes: { count: 1, minimum: 2, maximum: 2, average: 2 } } },
      ],
    },
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statystyki" }).click();
  await expect(page.getByText(/Średnia 70\.00 kg/)).toBeVisible();
  await expect(page.getByText(/seconds: 1 odpowiedzi/)).toBeVisible();
  await expect(page.getByText(/minutes: 1 odpowiedzi/)).toBeVisible();
});
