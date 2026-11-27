import { test, expect } from "@playwright/test";

test("participant can open registration and sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Private dinner / guest access")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create an account" })).toBeVisible();
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  await expect(page.getByText("A considered place at the table.")).toBeVisible();
  await expect(page.getByText(/recovery/i)).toHaveCount(0);
});

test("participant can identify and focus the primary sign-in action", async ({ page }) => {
  await page.goto("/");
  const signIn = page.getByRole("button", { name: "Sign in" });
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
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Continue on mobile" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sign in" })).toHaveCount(0);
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

  await expect(page.getByRole("heading", { name: "Continue on mobile" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Complete" })).toHaveCount(0);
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

  await expect(page.getByRole("heading", { name: "Complete" })).toBeVisible();
});

test("participant sees authentication errors", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({ status: 401, json: { message: "Invalid credentials" } }));
  await page.goto("/");
  await page.getByLabel("Identifier").fill("invalid@example.test");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Invalid credentials")).toBeVisible();
});

test("closed registration shows the message and blocks sign-up", async ({ page }) => {
  const message = "We don't want you here. Get out of here.";
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/registration-status", async (route) => route.fulfill({ json: { open: false, open_until: null, message } }));
  await page.goto("/");
  await expect(page.getByText(message)).toBeVisible();
  await expect(page.getByRole("button", { name: "Create an account" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
});

test("form loaded while open shows the closed message when submit is refused", async ({ page }) => {
  const message = "We don't want you here. Get out of here.";
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/registration-status", async (route) => route.fulfill({ json: { open: true, open_until: null, message: null } }));
  await page.route("**/api/auth/register", async (route) => route.fulfill({
    status: 403,
    json: { code: "registration_closed", message, field_errors: {} },
  }));
  await page.goto("/");
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Identifier").fill("new@example.test");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByRole("alert")).toHaveText(message);
  await expect(page.getByRole("button", { name: "Register" })).toBeDisabled();
});
