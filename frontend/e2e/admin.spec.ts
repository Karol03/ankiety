import { test, expect } from "@playwright/test";

test("participant cannot see administrator controls before authentication", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("administrator can configure a choice question", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/pages", async (route) => route.fulfill({
    json: [{ id: "page-1", position: 1, title: "First page", revision: 1 }],
  }));
  await page.route("**/api/admin/questions", async (route) => {
    const body = route.request().postDataJSON();
    if (body.response_format.kind !== "choice" || body.response_format.options.length !== 2) {
      await route.fulfill({ status: 422, json: { message: "Invalid question" } });
      return;
    }
    await route.fulfill({ status: 201, json: { id: "q1", ...body } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Admin" }).click();
  await page.getByLabel("Survey page").selectOption("page-1");
  await page.getByLabel("Question prompt").fill("Continue?");
  await page.getByLabel("Response format").selectOption("choice");
  await page.getByLabel("Choice options").fill("Yes, No");
  await page.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByText("Question added.")).toBeVisible();
});
