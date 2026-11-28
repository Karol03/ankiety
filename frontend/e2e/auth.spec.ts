import { test, expect } from "@playwright/test";

test("participant can open registration and sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Prywatna kolacja / dostęp dla gości")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Utwórz konto" })).toBeVisible();
  await page.getByRole("button", { name: "Utwórz konto" }).click();
  await expect(page.getByRole("heading", { name: "Utwórz konto" })).toBeVisible();
  await expect(page.getByText("Przemyślane miejsce przy stole.")).toBeVisible();
  await expect(page.getByText(/recovery/i)).toHaveCount(0);
});

test("participant can identify and focus the primary sign-in action", async ({ page }) => {
  await page.goto("/");
  const signIn = page.getByRole("button", { name: "Zaloguj się" });
  await expect(signIn).toBeVisible();
  await signIn.focus();
  await expect(signIn).toBeFocused();
});

test("participant entry point has no horizontal overflow on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
});

test("unauthenticated participant entry remains mobile-only on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Kontynuuj na urządzeniu mobilnym" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toHaveCount(0);
});

test("authenticated participant remains blocked from the survey on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: {
      account: { id: "p1", identifier: "guest@example.test", role: "participant" },
      next: { status: "completed", total_pages: 1 },
    },
  }));
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Kontynuuj na urządzeniu mobilnym" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dziękujemy za zaangażowanie" })).toHaveCount(0);
});

test("authenticated participant can use the survey on a supported mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: {
      account: { id: "p1", identifier: "guest@example.test", role: "participant" },
      next: { status: "completed", total_pages: 1 },
    },
  }));
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Dziękujemy za zaangażowanie" })).toBeVisible();
});

test("participant sees authentication errors", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    status: 401,
    json: {
      code: "invalid_credentials",
      message: "Konto nie istnieje",
      field_errors: {},
    },
  }));
  await page.goto("/");
  await page.getByLabel("E-mail", { exact: true }).fill("invalid@example.test");
  await page.getByLabel("Hasło").fill("Hasło123!");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByText("Konto nie istnieje")).toBeVisible();
});

test("closed registration shows the message only after pressing Utwórz konto", async ({ page }) => {
  const message = "Rejestracja zostanie włączona niebawem. Zostańcie z nami!";
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/registration-status", async (route) => route.fulfill({ json: { open: false, open_until: null, message } }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Utwórz konto" })).toBeVisible();
  await expect(page.getByText(message)).toHaveCount(0);
  await page.getByRole("button", { name: "Utwórz konto" }).click();
  await expect(page.getByText(message)).toBeVisible();
  await expect(page.getByLabel("Imię", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Utwórz konto" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Zaloguj się" })).toBeEnabled();
});

test("form loaded while open shows the closed message when submit is refused", async ({ page }) => {
  const message = "Rejestracja zostanie włączona niebawem. Zostańcie z nami!";
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/registration-status", async (route) => route.fulfill({ json: { open: true, open_until: null, message: null } }));
  await page.route("**/api/auth/register", async (route) => route.fulfill({
    status: 403,
    json: { code: "registration_closed", message, field_errors: {} },
  }));
  await page.goto("/");
  await page.getByRole("button", { name: "Utwórz konto" }).click();
  await page.getByLabel("Imię", { exact: true }).fill("Gość");
  await page.getByLabel("E-mail", { exact: true }).fill("new@example.test");
  await page.getByLabel("Hasło").fill("Hasło123!");
  await page.getByRole("button", { name: "Utwórz konto" }).click();
  await expect(page.getByRole("alert")).toHaveText(message);
  await expect(page.getByRole("button", { name: "Utwórz konto" })).toBeDisabled();
});

test.describe("/rejestracja", () => {
  async function mockGuest(page: import("@playwright/test").Page, open = true) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
    await page.route("**/api/auth/me", (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
    await page.route("**/api/auth/registration-status", (route) => route.fulfill({
      json: open ? { open: true, open_until: null, message: null } : { open: false, open_until: null, message: "Rejestracja jest zamknięta." },
    }));
  }

  test("opens the registration form directly", async ({ page }) => {
    await mockGuest(page);
    await page.goto("/rejestracja");
    await expect(page.getByRole("heading", { name: "Utwórz konto" })).toBeVisible();
    await expect(page.getByLabel("Imię", { exact: true })).toBeVisible();
  });

  test("keeps the address in sync with the form and supports the back button", async ({ page }) => {
    await mockGuest(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Utwórz konto" }).click();
    await expect(page).toHaveURL(/\/rejestracja$/);
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
    await expect(page).not.toHaveURL(/rejestracja/);
  });

  test("shows the closed message when registration is closed", async ({ page }) => {
    await mockGuest(page, false);
    await page.goto("/rejestracja");
    await expect(page.getByRole("alert")).toHaveText("Rejestracja jest zamknięta.");
  });
});
