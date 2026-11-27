import { expect, test } from "@playwright/test";

test("API failure is displayed as Polish fallback feedback", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/registration-status", (route) => route.fulfill({ json: { open: true, open_until: null, message: null } }));
  await page.route("**/api/auth/login**", (route) => route.fulfill({ status: 401, json: { code: "authentication_required", message: "Nieprawidłowe dane logowania", field_errors: {} } }));
  await page.goto("/");
  await page.getByLabel("E-mail", { exact: true }).fill("brak@example.test");
  await page.getByLabel("Hasło").fill("haslohaslo");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("alert")).toHaveText(/(Nieprawidłowe dane logowania|Uwierzytelnienie jest wymagane)/);
});

test("missing route fallback remains Polish", async ({ page }) => {
  await page.goto("/nie-istnieje");
  await expect(page.locator("body")).not.toContainText(/Not found|Frontend is not installed/);
});
