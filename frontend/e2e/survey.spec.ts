import { test, expect } from "@playwright/test";

test("participant sees mobile survey entry point", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("participant panel explains desktop viewport restriction", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await expect(page.getByText("available on mobile devices only")).toBeVisible();
});

test("participant must answer required configured formats before advancing", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    json: { account: { id: "p1", identifier: "p@example.test", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 2 } },
  }));
  await page.route("**/api/survey/pages/page-1", async (route) => route.fulfill({
    json: {
      id: "page-1", position: 1, title: "First page", revision: 1,
      questions: [
        { id: "number", position: 1, prompt: "Age", response_format: { kind: "number" }, required: true, revision: 1 },
        { id: "choice", position: 2, prompt: "Choice", response_format: { kind: "choice", options: ["Yes", "No"] }, required: true, revision: 1 },
      ],
    },
  }));
  await page.route("**/api/survey/pages/page-1/submissions", async (route) => route.fulfill({
    status: 201,
    json: { submission_id: "s1", submitted_page_id: "page-1", next: { kind: "completed" } },
  }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Identifier").fill("p@example.test");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Guest questionnaire")).toBeVisible();
  await expect(page.getByRole("heading", { name: "First page" })).toBeVisible();
  await page.getByRole("button", { name: "Submit and continue" }).click();
  await expect(page.getByText("Response required for: Age")).toBeVisible();
  await page.getByLabel("Age").fill("42");
  await page.getByLabel("Choice").selectOption("Yes");
  await page.getByRole("button", { name: "Submit and continue" }).click();
  await expect(page.getByRole("heading", { name: "Complete" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Your survey is complete.");
});

test("participant can search and select one list-choose option", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    json: { account: { id: "p1", identifier: "p@example.test", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 1 } },
  }));
  await page.route("**/api/survey/pages/page-1", async (route) => route.fulfill({
    json: {
      id: "page-1", position: 1, title: "First page", revision: 1,
      questions: [
        {
          id: "preference",
          position: 1,
          prompt: "Preference",
          response_format: { kind: "list-choose", options: ["Alpha", "Beta", "Gamma"] },
          required: true,
          revision: 1,
        },
      ],
    },
  }));
  await page.route("**/api/survey/pages/page-1/submissions", async (route) => {
    const request = route.request();
    const payload = request.postDataJSON();
    expect(payload.responses).toEqual([{ question_id: "preference", value: "Beta" }]);
    await route.fulfill({
      status: 201,
      json: { submission_id: "s1", submitted_page_id: "page-1", next: { kind: "completed" } },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Identifier").fill("p@example.test");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabel("Preference search").fill("be");
  await expect(page.getByLabel("Beta")).toBeVisible();
  await expect(page.getByLabel("Alpha")).toHaveCount(0);
  await page.getByLabel("Beta").check();
  await page.getByLabel("Preference search").fill("");
  await page.getByLabel("Gamma").check();
  await page.getByLabel("Beta").check();
  await page.getByRole("button", { name: "Submit and continue" }).click();
  await expect(page.getByRole("heading", { name: "Complete" })).toBeVisible();
});

test("participant can reach and review list-choose options by keyboard", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    json: { account: { id: "p1", identifier: "p@example.test", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 1 } },
  }));
  await page.route("**/api/survey/pages/page-1", async (route) => route.fulfill({
    json: {
      id: "page-1", position: 1, title: "First page", revision: 1,
      questions: [{
        id: "preference", position: 1, prompt: "Preference",
        response_format: { kind: "list-choose", options: ["Alpha", "Beta", "Gamma"] },
        required: true, revision: 1,
      }],
    },
  }));
  await page.route("**/api/survey/pages/page-1/submissions", async (route) => route.fulfill({
    status: 201,
    json: { submission_id: "s1", submitted_page_id: "page-1", next: { kind: "completed" } },
  }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Identifier").fill("p@example.test");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabel("Preference search").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Alpha")).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByLabel("Beta")).toBeChecked();
});
