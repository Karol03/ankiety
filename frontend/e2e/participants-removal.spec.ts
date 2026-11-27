import { test, expect } from "@playwright/test";

test("administrator can retry a failed participant removal", async ({ page }) => {
  await page.route("**/api/auth/csrf", (route) => route.fulfill({ json: { csrf_token: "csrf" } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({
    json: { account: { id: "admin", identifier: "admin@example.test", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/participants", (route) => route.fulfill({
    json: {
      participants: [{ id: "p1", identifier: "guest@example.test", status: "active", answered_count: 0, question_count: 0, questions: [] }],
      question_count: 0,
      refreshed_at: "now",
    },
  }));
  let attempts = 0;
  await page.route("**/api/admin/participants/p1", async (route) => {
    if (route.request().method() !== "DELETE") return route.continue();
    attempts += 1;
    if (attempts === 1) {
      await route.fulfill({ status: 503, json: { code: "database_unavailable", message: "Operacja usunięcia nie powiodła się. Spróbuj ponownie." } });
    } else {
      await route.fulfill({ json: { id: "p1", status: "removed", deleted_response_count: 0 } });
    }
  });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Usuń" }).click();
  await page.getByRole("button", { name: "Potwierdź usunięcie" }).click();
  await expect(page.getByText("Baza danych jest zajęta lub niedostępna. Spróbuj ponownie")).toBeVisible();
  await page.getByRole("button", { name: "Potwierdź usunięcie" }).click();
  await expect(page.getByText("Uczestnik i jego odpowiedzi zostały usunięte.")).toBeVisible();
});
