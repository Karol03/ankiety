import { test, expect } from "@playwright/test";

test("participant cannot see administrator controls before authentication", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("administrator can open the panel sign-in flow on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.goto("/panel");

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Continue on mobile" })).toHaveCount(0);
});

test("administrator sign-in form stays within the desktop viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.goto("/panel");

  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Identifier")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("administrator can sign in to the panel from desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    json: {
      account: { id: "a1", identifier: "admin@example.test", role: "administrator" },
      next: { status: "completed", total_pages: 1 },
    },
  }));
  await page.route("**/api/admin/participants", async (route) => route.fulfill({ json: { participants: [] } }));
  await page.goto("/panel");
  await page.getByLabel("Identifier").fill("admin@example.test");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("heading", { name: "Administration panel" })).toBeVisible();
});

test("administrator can retry after invalid desktop panel credentials", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Authentication required" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    status: 401,
    json: { message: "Invalid credentials" },
  }));
  await page.goto("/panel");
  await page.getByLabel("Identifier").fill("admin@example.test");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toHaveText("Invalid credentials");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
});

test("administrator panel stays reachable without desktop overflow", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: {
      account: { id: "a1", identifier: "admin@example.test", role: "administrator" },
      next: { status: "completed", total_pages: 1 },
    },
  }));
  await page.route("**/api/admin/participants", async (route) => route.fulfill({ json: { participants: [] } }));
  await page.goto("/panel");

  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  await expect(page.getByRole("heading", { name: "Administration panel" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Participants" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Questions" })).toBeVisible();
});

test("administrator can configure a choice question", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/pages", async (route) => route.fulfill({
    json: [{ id: "page-1", position: 1, title: "First page", revision: 1 }],
  }));
  await page.route("**/api/admin/questions", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: [] });
      return;
    }
    const body = route.request().postDataJSON();
    if (body.response_format.kind !== "choice" || body.response_format.options.length !== 2) {
      await route.fulfill({ status: 422, json: { message: "Invalid question" } });
      return;
    }
    await route.fulfill({ status: 201, json: { id: "q1", revision: 1, ...body } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Admin" }).click();
  await page.getByLabel("Survey page").selectOption("page-1");
  await page.getByLabel("Question prompt").fill("Continue?");
  await page.getByLabel("Response format").selectOption("choice");
  await page.getByLabel("Choice options").fill("Yes, No");
  await page.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByText("Question added.")).toBeVisible();
});

test("administrator can edit an existing list-choose question", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/pages", async (route) => route.fulfill({
    json: [{ id: "page-1", position: 1, title: "First page", revision: 1 }],
  }));
  await page.route("**/api/admin/questions", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        json: [{
          id: "q1", page_id: "page-1", position: 1, prompt: "Preference", revision: 1, required: false,
          response_format: { kind: "list-choose", options: ["Alpha", "Beta"] },
        }],
      });
      return;
    }
    await route.fulfill({ status: 404, json: { message: "Unexpected method" } });
  });
  await page.route("**/api/admin/questions/q1", async (route) => {
    expect(route.request().method()).toBe("PUT");
    const body = route.request().postDataJSON();
    expect(body.response_format).toEqual({ kind: "list-choose", options: ["Beta", "Gamma"] });
    await route.fulfill({ status: 200, json: { id: "q1", revision: 2, ...body } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Admin" }).click();
  await page.getByLabel("Existing question").selectOption("q1");
  await page.getByLabel("List options").fill("Beta\nGamma");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Question updated.")).toBeVisible();
});

test("administrator can disable and enable registration", async ({ page }) => {
  let state = { enabled: true, open: true, open_until: null as string | null };
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin@example.test", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/participants", async (route) => route.fulfill({ json: { participants: [] } }));
  await page.route("**/api/admin/statistics/configuration", async (route) => route.fulfill({
    json: { id: "", event_key: "current", selected_question_ids: [], compilation_rules: {}, updated_at: "", revision: 0 },
  }));
  await page.route("**/api/admin/registration", async (route) => {
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON();
      state = { enabled: body.enabled, open: body.enabled, open_until: body.duration_minutes ? "2030-01-01T10:00:00+00:00" : null };
    }
    await route.fulfill({ json: state });
  });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Configuration" }).click();
  await expect(page.getByTestId("registration-state")).toHaveText("Open");
  await page.getByRole("button", { name: "Disable registration" }).click();
  await expect(page.getByTestId("registration-state")).toHaveText("Closed");
  await page.getByLabel("Registration duration").fill("2");
  await page.getByLabel("Duration unit").selectOption("hours");
  await page.getByRole("button", { name: "Enable registration" }).click();
  await expect(page.getByTestId("registration-state")).toContainText("Open until");
});

test("administrator configures number range and units and sees min>max rejected", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/pages", async (route) => route.fulfill({
    json: [{ id: "page-1", position: 1, title: "First page", revision: 1 }],
  }));
  const saved: unknown[] = [];
  await page.route("**/api/admin/questions", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: [] });
      return;
    }
    const body = route.request().postDataJSON();
    if (body.response_format.min > body.response_format.max) {
      await route.fulfill({ status: 422, json: { message: "Number minimum must not exceed maximum" } });
      return;
    }
    saved.push(body.response_format);
    await route.fulfill({ status: 201, json: { id: "q1", revision: 1, ...body } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Admin" }).click();
  await page.getByLabel("Survey page").selectOption("page-1");
  await page.getByLabel("Question prompt").fill("Weight");
  await page.getByLabel("Response format").selectOption("number");
  await page.getByLabel("Minimum", { exact: true }).fill("10");
  await page.getByLabel("Maximum", { exact: true }).fill("5");
  await page.getByLabel("Units").fill("kg, lb");
  await page.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByText("Question added.")).toHaveCount(0);
  await page.getByLabel("Minimum", { exact: true }).fill("30");
  await page.getByLabel("Maximum", { exact: true }).fill("250");
  await page.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByText("Question added.")).toBeVisible();
  expect(saved[0]).toMatchObject({ kind: "number", min: 30, max: 250, units: ["kg", "lb"] });
});
