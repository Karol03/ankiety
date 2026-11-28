import { test, expect } from "@playwright/test";

async function mockAdmin(page: import("@playwright/test").Page) {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  // The page recalculates on open; failing that it shows the saved snapshot.
  await page.route("**/api/admin/statistics/refresh", (route) => route.fulfill({ status: 503, json: { detail: "busy" } }));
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

test("administrator sees entered numbers with units and no min/max/average", async ({ page }) => {
  await mockAdmin(page);
  await page.unroute("**/api/admin/statistics");
  await page.route("**/api/admin/statistics", (route) => route.fulfill({
    json: {
      id: "snapshot", state: "ready", dataset_as_of: "now", extracted_at: "now",
      headline: { event_context: "Current event", invited_count: 2, submission_count: 2, completed_count: 2, incomplete_count: 0, completion_rate: 1 },
      question_summaries: [
        { question_id: "q1", question_revision: 1, prompt: "Weight", kind: "number", response_count: 1, missing_count: 0, units: ["kg"], values: [{ value: 70, unit: "kg" }] },
        { question_id: "q2", question_revision: 1, prompt: "Time", kind: "number", response_count: 2, missing_count: 0, units: ["seconds", "minutes"], values: [{ value: 30, unit: "seconds" }, { value: 2, unit: "minutes" }] },
      ],
    },
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statystyki" }).click();
  const lists = page.getByRole("list", { name: "Wpisane liczby" });
  await expect(lists.nth(0).getByRole("listitem")).toHaveText(["70 kg"]);
  await expect(lists.nth(1).getByRole("listitem")).toHaveText(["30 seconds", "2 minutes"]);
  // No min / max / average for numbers: units can differ between answers.
  await expect(page.getByText(/Min\.|Maks\.|Średnia/)).toHaveCount(0);
});

test("administrator sees per-question statistics by question type", async ({ page }) => {
  await mockAdmin(page);
  await page.unroute("**/api/admin/statistics");
  const options = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`Opcja ${i + 1}`, 14 - i]));
  const texts = Array.from({ length: 12 }, (_, i) => `Odpowiedź ${i + 1}`);
  await page.route("**/api/admin/statistics", (route) => route.fulfill({
    json: {
      id: "snapshot", state: "ready", dataset_as_of: "now", extracted_at: "now",
      headline: { event_context: "Current event", invited_count: 3, submission_count: 3, completed_count: 3, incomplete_count: 0, completion_rate: 1 },
      question_summaries: [
        { question_id: "s", question_revision: 1, prompt: "Ocena", kind: "scale", response_count: 3, missing_count: 0, distribution: { "1": 0, "2": 1, "3": 2 } },
        { question_id: "l", question_revision: 1, prompt: "Utwór", kind: "list-choose", response_count: 105, missing_count: 0, distribution: options },
        { question_id: "n", question_revision: 1, prompt: "Waga", kind: "number", response_count: 2, missing_count: 1, unit: "kg", values: [{ value: 70, unit: "kg" }, { value: 82.5, unit: "kg" }] },
        { question_id: "t", question_revision: 1, prompt: "Uwagi", kind: "text", response_count: 12, missing_count: 0, responses: texts },
      ],
    },
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statystyki" }).click();

  await expect(page.getByRole("img", { name: "Ocena: 1 – 0, 2 – 1, 3 – 2" })).toBeVisible();

  const listTable = page.locator(".stats-question", { hasText: "Utwór" }).locator("tbody tr");
  await expect(listTable).toHaveCount(10);
  await page.locator(".stats-question", { hasText: "Utwór" }).getByRole("button", { name: "Pokaż wszystkie (14)" }).click();
  await expect(listTable).toHaveCount(14);
  await page.locator(".stats-question", { hasText: "Utwór" }).getByRole("button", { name: "Zwiń" }).click();
  await expect(listTable).toHaveCount(10);

  await expect(page.getByRole("list", { name: "Wpisane liczby" }).getByRole("listitem")).toHaveText(["70 kg", "82.5 kg"]);

  const textItems = page.locator(".stats-text-list li");
  await expect(textItems).toHaveCount(10);
  await page.locator(".stats-question", { hasText: "Uwagi" }).getByRole("button", { name: "Pokaż wszystkie (12)" }).click();
  await expect(textItems).toHaveCount(12);
});
