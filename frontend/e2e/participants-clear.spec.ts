import { test, expect } from "@playwright/test";

const participant = {
  id: "p1", identifier: "guest@example.test", status: "active", answered_count: 2, question_count: 2,
  questions: [
    { question_id: "q1", prompt: "Imię", answered: true, question_revision: 1, submitted_at: "now" },
    { question_id: "q2", prompt: "Wiek", answered: true, question_revision: 1, submitted_at: "now" },
  ],
};

async function mockAdmin(page: import("@playwright/test").Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@example.test", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/participants", (route) => route.fulfill({ json: { participants: [participant], question_count: 2, refreshed_at: "now" } }));
}

test("administrator clears one answer from the participant profile", async ({ page }) => {
  await mockAdmin(page);
  let responses = [
    { response_id: "r1", question_id: "q1", question_revision: 1, prompt: "Imię", response: "Ada", submitted_at: "now", script_run: null },
    { response_id: "r2", question_id: "q2", question_revision: 1, prompt: "Wiek", response: 30, submitted_at: "now", script_run: null },
  ];
  await page.route("**/api/admin/participants/p1", (route) => route.fulfill({ json: { id: "p1", identifier: participant.identifier, status: "active", responses } }));
  let cleared = "";
  await page.route("**/api/admin/participants/p1/responses/**", async (route) => {
    expect(route.request().method()).toBe("DELETE");
    cleared = route.request().url().split("/").pop()!;
    responses = responses.filter((response) => response.question_id !== cleared);
    await route.fulfill({ json: { id: "p1", question_id: cleared, cleared_response_count: 1 } });
  });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Otwórz profil" }).click();
  await page.locator(".profile-response", { hasText: "Wiek" }).getByRole("button", { name: "Wyczyść odpowiedź" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Wyczyść odpowiedź" }).click();
  await expect(page.getByText("Odpowiedź na „Wiek” została wyczyszczona.")).toBeVisible();
  expect(cleared).toBe("q2");
  await expect(page.locator(".profile-response")).toHaveCount(1);
});

test("administrator clears all answers from the participant list", async ({ page }) => {
  await mockAdmin(page);
  let called = false;
  await page.route("**/api/admin/participants/p1/responses", async (route) => {
    expect(route.request().method()).toBe("DELETE");
    called = true;
    await route.fulfill({ json: { id: "p1", question_id: null, cleared_response_count: 2 } });
  });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Wyczyść odpowiedzi" }).click();
  await expect(page.getByRole("dialog")).toContainText("konto pozostanie");
  await page.getByRole("dialog").getByRole("button", { name: "Wyczyść odpowiedzi" }).click();
  await expect(page.getByText("Odpowiedzi uczestnika guest@example.test zostały wyczyszczone.")).toBeVisible();
  expect(called).toBe(true);
});
