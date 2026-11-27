import { test, expect } from "@playwright/test";

test("participant can open registration and sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Create an account" })).toBeVisible();
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  await expect(page.getByText(/recovery/i)).toHaveCount(0);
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
