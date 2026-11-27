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
  await page.getByRole("button", { name: "Statistics" }).click();
  await expect(page.getByRole("heading", { name: "Statistics" })).toBeVisible();
  await expect(page.getByText("Incomplete")).toBeVisible();
  await expect(page.getByText("Would you attend?")).toBeVisible();
});

test("participant cannot see the administrator panel", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "guest", identifier: "guest@example.test", role: "participant" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.goto("/panel");
  await expect(page.getByText("Administration panel")).not.toBeVisible();
});

test("administrator can refresh statistics and see empty state", async ({ page }) => {
  await mockAdmin(page);
  await page.route("**/api/admin/statistics/refresh", (route) => route.fulfill({
    json: { id: null, state: "empty", dataset_as_of: null, extracted_at: null, headline: { event_context: "Current event" }, question_summaries: [] },
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statistics" }).click();
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("No responses are available yet.")).toBeVisible();
  await expect(page.getByText("Statistics refreshed.")).toBeVisible();
});

test("administrator sees a retryable statistics error", async ({ page }) => {
  await mockAdmin(page);
  await page.route("**/api/admin/statistics/refresh", (route) => route.fulfill({
    status: 503, contentType: "application/json", body: JSON.stringify({ detail: "Statistics are temporarily unavailable" }),
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statistics" }).click();
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("Statistics are temporarily unavailable")).toBeVisible();
});
