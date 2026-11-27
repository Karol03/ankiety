import { test, expect } from "@playwright/test";

async function mockAdmin(page: import("@playwright/test").Page) {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/participants", (route) => route.fulfill({
    json: {
      participants: [{
        id: "p1",
        identifier: "guest@example.test",
        status: "active",
        answered_count: 1,
        question_count: 2,
        questions: [
          { question_id: "q1", prompt: "Attendance", answered: true, question_revision: 1 },
          { question_id: "q2", prompt: "Dietary needs", answered: false, question_revision: 1 },
        ],
      }],
      question_count: 2,
      refreshed_at: "now",
    },
  }));
}

test("administrator can review progress without raw responses in the list", async ({ page }) => {
  await mockAdmin(page);
  await page.goto("/panel");
  await expect(page.getByRole("heading", { name: "Uczestnicy" })).toBeVisible();
  await expect(page.getByText("guest@example.test")).toBeVisible();
  await expect(page.getByText("Udzielono odpowiedzi na 1 z 2 pytań")).toBeVisible();
  await expect(page.getByText("Ada")).not.toBeVisible();
});

test("administrator must open a profile before seeing responses", async ({ page }) => {
  await mockAdmin(page);
  await page.route("**/api/admin/participants/p1", (route) => route.fulfill({
    json: {
      id: "p1",
      identifier: "guest@example.test",
      status: "active",
      responses: [{ question_id: "q1", question_revision: 1, prompt: "Attendance", response: "Yes", submitted_at: "now" }],
    },
  }));
  await page.goto("/panel");
  await page.getByRole("button", { name: "Otwórz profil" }).click();
  await expect(page.getByRole("heading", { name: "guest@example.test" })).toBeVisible();
  await expect(page.getByText("Yes")).toBeVisible();
});

test("administrator can cancel and confirm destructive removal", async ({ page }) => {
  await mockAdmin(page);
  let removed = false;
  await page.route("**/api/admin/participants/p1", async (route) => {
    if (route.request().method() === "DELETE") {
      removed = true;
      await route.fulfill({ json: { id: "p1", status: "removed", deleted_response_count: 1 } });
      return;
    }
    await route.fulfill({ json: { id: "p1", identifier: "guest@example.test", status: "active", responses: [] } });
  });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Usuń" }).click();
  await expect(page.getByRole("heading", { name: "Usunąć guest@example.test?" })).toBeVisible();
  await page.getByRole("button", { name: "Anuluj" }).click();
  await expect(page.getByRole("heading", { name: "Usunąć guest@example.test?" })).not.toBeVisible();
  await page.getByRole("button", { name: "Usuń" }).click();
  await page.getByRole("button", { name: "Potwierdź usunięcie" }).click();
  await expect.poll(() => removed).toBe(true);
  await expect(page.getByText("Uczestnik i jego odpowiedzi zostały usunięte.")).toBeVisible();
});
