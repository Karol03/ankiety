import { expect, test } from "@playwright/test";

test("administrator panel presents Polish navigation and registration controls", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/participants", (route) => route.fulfill({ json: { participants: [] } }));
  await page.goto("/panel");

  await expect(page.getByRole("heading", { name: "Panel administracyjny" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Uczestnicy" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pytania" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Konfiguracja" })).toBeVisible();
});
