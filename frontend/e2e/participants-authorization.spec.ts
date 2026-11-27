import { test, expect } from "@playwright/test";

test("participant cannot see participant management controls", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "guest", identifier: "guest@example.test", role: "participant" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.goto("/panel");
  await expect(page.getByText("Administration panel")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Remove" })).not.toBeVisible();
});

test("removed participant cannot submit or resume the event", async ({ page }) => {
  let removed = false;
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", async (route) => {
    if (removed) {
      await route.fulfill({ status: 401, json: { code: "authentication_required", message: "Session expired" } });
      return;
    }
    await route.fulfill({
      json: {
        account: { id: "guest", identifier: "guest@example.test", role: "participant" },
        next: { status: "in_progress", total_pages: 1, page_id: "page-1" },
      },
    });
  });
  await page.route("**/api/survey/pages/page-1", (route) => route.fulfill({
    json: { id: "page-1", position: 1, title: "Guest details", revision: 1, questions: [] },
  }));
  await page.route("**/api/survey/pages/page-1/submissions", async (route) => {
    if (removed) {
      await route.fulfill({ status: 403, json: { code: "forbidden", message: "Participant access is no longer available" } });
      return;
    }
    await route.fulfill({ status: 201, json: { submission_id: "s1", submitted_page_id: "page-1", next: { kind: "completed" } } });
  });

  await page.goto("/");
  await expect(page.getByRole("button", { name: "Submit and continue" })).toBeVisible();
  removed = true;
  await page.getByRole("button", { name: "Submit and continue" }).click();
  await expect(page.getByText("Participant access is no longer available")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
