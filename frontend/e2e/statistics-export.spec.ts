import { test, expect } from "@playwright/test";

test("administrator can request a PDF presentation", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/statistics", (route) => route.fulfill({
    json: { id: "snapshot", state: "ready", dataset_as_of: "now", extracted_at: "now", headline: { event_context: "Current event", invited_count: 1, submission_count: 1, completed_count: 1, incomplete_count: 0, completion_rate: 1 }, question_summaries: [] },
  }));
  await page.route("**/api/admin/statistics/present", (route) => route.fulfill({
    json: { job_id: "job", state: "ready", download_url: "/api/admin/statistics/presentations/job.pdf" },
  }));
  await page.route("**/api/admin/statistics/presentations/job.pdf", (route) => route.fulfill({
    status: 200, contentType: "application/pdf", body: Buffer.from("%PDF-test"),
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statistics" }).click();
  await page.getByRole("button", { name: "Extract PDF" }).click();
  await expect(page.getByText("Presentation downloaded.")).toBeVisible();
});

test("administrator cannot extract an empty snapshot", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/statistics", (route) => route.fulfill({
    json: { id: "empty", state: "empty", dataset_as_of: null, extracted_at: null, headline: { event_context: "Current event" }, question_summaries: [] },
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statistics" }).click();
  await expect(page.getByText("No responses are available yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Extract PDF" })).toBeDisabled();
});

test("administrator sees a retryable extraction failure", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/statistics", (route) => route.fulfill({
    json: { id: "snapshot", state: "ready", dataset_as_of: "now", extracted_at: "now", headline: { event_context: "Current event", invited_count: 1, submission_count: 1, completed_count: 1, incomplete_count: 0, completion_rate: 1 }, question_summaries: [] },
  }));
  await page.route("**/api/admin/statistics/present", (route) => route.fulfill({
    status: 422, contentType: "application/json", body: JSON.stringify({ detail: "The presentation provider is temporarily unavailable; retry the export" }),
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Statistics" }).click();
  await page.getByRole("button", { name: "Extract PDF" }).click();
  await expect(page.getByText("The presentation provider is temporarily unavailable; retry the export")).toBeVisible();
});
