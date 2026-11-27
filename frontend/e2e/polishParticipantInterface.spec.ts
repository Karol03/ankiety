import { expect, test } from "@playwright/test";

async function mockUnauthenticated(page: import("@playwright/test").Page) {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/registration-status", (route) => route.fulfill({ json: { open: true, open_until: null, message: null } }));
}

test.describe("polski interfejs uczestnika", () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    test(`logowanie i rejestracja używają polskich etykiet (${viewport.width}px)`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await mockUnauthenticated(page);
      await page.goto("/");

      if (viewport.width > 768) {
        await expect(page.getByRole("heading", { name: "Kontynuuj na urządzeniu mobilnym" })).toBeVisible();
        return;
      }

      await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
      await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
      await expect(page.getByLabel("Hasło")).toBeVisible();
      await page.getByRole("button", { name: "Utwórz konto" }).click();
      await expect(page.getByRole("heading", { name: "Utwórz konto" })).toBeVisible();
      await expect(page.getByLabel("Imię", { exact: true })).toBeVisible();
    });
  }

  test("wymagane pole pokazuje polski komunikat", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockUnauthenticated(page);
    await page.route("**/api/auth/login", (route) => route.fulfill({
      status: 200,
      json: { account: { id: "p1", identifier: "guest", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 1 } },
    }));
    await page.route("**/api/survey/pages/page-1", (route) => route.fulfill({
      json: {
        id: "page-1", position: 1, title: "Pytania", revision: 1,
        questions: [{ id: "q1", position: 1, prompt: "Imię", response_format: { kind: "text" }, required: true, revision: 1 }],
      },
    }));
    await page.goto("/");
    await page.getByLabel("E-mail", { exact: true }).fill("guest@example.test");
    await page.getByLabel("Hasło").fill("Hasło123!");
    await page.getByRole("button", { name: "Zaloguj się" }).click();
    await page.getByRole("button", { name: "Następne" }).click();
    await expect(page.getByRole("alert")).toHaveText("Odpowiedź jest wymagana dla: Imię");
  });
});
