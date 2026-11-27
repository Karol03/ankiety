import { test, expect } from "@playwright/test";

test("participant cannot see administrator controls before authentication", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
});

test("administrator can open the panel sign-in flow on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.goto("/panel");

  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kontynuuj na urządzeniu mobilnym" })).toHaveCount(0);
});

test("administrator sign-in form stays within the desktop viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.goto("/panel");

  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Hasło")).toBeVisible();
});

test("administrator can sign in to the panel from desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    json: {
      account: { id: "a1", identifier: "admin@example.test", role: "administrator" },
      next: { status: "completed", total_pages: 1 },
    },
  }));
  await page.route("**/api/admin/participants", async (route) => route.fulfill({ json: { participants: [] } }));
  await page.goto("/panel");
  await page.getByLabel("E-mail", { exact: true }).fill("admin@example.test");
  await page.getByLabel("Hasło").fill("Hasło123!");
  await page.getByRole("button", { name: "Zaloguj się" }).click();

  await expect(page.getByRole("heading", { name: "Panel administracyjny" })).toBeVisible();
});

test("administrator can retry after invalid desktop panel credentials", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    status: 401,
    json: { message: "Nieprawidłowe dane logowania" },
  }));
  await page.goto("/panel");
  await page.getByLabel("E-mail", { exact: true }).fill("admin@example.test");
  await page.getByLabel("Hasło").fill("wrong-password");
  await page.getByRole("button", { name: "Zaloguj się" }).click();

  await expect(page.getByRole("alert")).toHaveText("Nieprawidłowe dane logowania");
  await expect(page.getByRole("button", { name: "Zaloguj się" })).toBeEnabled();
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
  await expect(page.getByRole("heading", { name: "Panel administracyjny" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Uczestnicy" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pytania" })).toBeVisible();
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
  await page.getByRole("button", { name: "Otwórz administrację" }).click();
  await page.getByRole("button", { name: "Nowe pytanie" }).click();
  await page.getByLabel("Treść pytania").fill("Continue?");
  await page.getByLabel("Typ pytania").selectOption("choice");
  await page.getByLabel("Opcje wyboru").fill("Yes\nNo");
  await page.getByRole("button", { name: "Dodaj pytanie" }).click();
  await expect(page.getByText("Pytanie zostało dodane.")).toBeVisible();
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
  await page.getByRole("button", { name: "Otwórz administrację" }).click();
  await page.getByRole("button", { name: "Preference", exact: true }).click();
  await page.getByLabel("Opcje listy").fill("Beta\nGamma");
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(page.getByText("Pytanie zostało zaktualizowane.")).toBeVisible();
});

test("administrator can import ordered list-choose options from a txt file", async ({ page }) => {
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
    expect(body.response_format).toEqual({ kind: "list-choose", options: ["Alpha", "Beta", "Gamma"] });
    await route.fulfill({ status: 201, json: { id: "q1", revision: 1, ...body } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Otwórz administrację" }).click();
  await page.getByRole("button", { name: "Nowe pytanie" }).click();
  await page.getByLabel("Treść pytania").fill("Preference");
  await page.getByLabel("Typ pytania").selectOption("list-choose");
  await page.getByLabel("Importuj opcje z pliku TXT").setInputFiles({
    name: "options.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("\uFEFF Alpha \r\n\r\nBeta\rGamma  "),
  });
  await expect(page.getByRole("status")).toHaveText("Wybrany plik: options.txt");
  await expect(page.getByLabel("Opcje listy")).toHaveValue("Alpha\nBeta\nGamma");
  await page.getByRole("button", { name: "Dodaj pytanie" }).click();
  await expect(page.getByText("Pytanie zostało dodane.")).toBeVisible();
});

test("administrator gets Polish feedback and keeps options after invalid txt import", async ({ page }) => {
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
    await route.fulfill({ status: 201, json: {} });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Otwórz administrację" }).click();
  await page.getByRole("button", { name: "Preference", exact: true }).click();
  await page.getByLabel("Importuj opcje z pliku TXT").setInputFiles({
    name: "options.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Alpha\nAlpha"),
  });
  await expect(page.getByRole("alert")).toHaveText("Plik musi mieć rozszerzenie .txt.");
  await expect(page.getByLabel("Opcje listy")).toHaveValue("Alpha\nBeta");
});

test("administrator can disable and enable registration", async ({ page }) => {
  let state = { enabled: true, open: true, open_until: null as string | null };
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin@example.test", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  await page.route("**/api/admin/participants", async (route) => route.fulfill({ json: { participants: [] } }));
  await page.route("**/api/admin/registration", async (route) => {
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON();
      state = { enabled: body.enabled, open: body.enabled, open_until: body.duration_minutes ? "2030-01-01T10:00:00+00:00" : null };
    }
    await route.fulfill({ json: state });
  });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Konfiguracja" }).click();
  await expect(page.getByTestId("registration-state")).toHaveText("Otwarta");
  await page.getByRole("button", { name: "Wyłącz rejestrację" }).click();
  await expect(page.getByTestId("registration-state")).toHaveText("Zamknięta");
  await page.getByLabel("Czas trwania rejestracji").fill("2");
  await page.getByLabel("Jednostka czasu").selectOption("hours");
  await page.getByRole("button", { name: "Włącz rejestrację" }).click();
  await expect(page.getByTestId("registration-state")).toContainText("Otwarta do");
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
      await route.fulfill({ status: 422, json: { message: "Minimum liczby nie może być większe od maksimum" } });
      return;
    }
    saved.push(body.response_format);
    await route.fulfill({ status: 201, json: { id: "q1", revision: 1, ...body } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Otwórz administrację" }).click();
  await page.getByRole("button", { name: "Nowe pytanie" }).click();
  await page.getByLabel("Treść pytania").fill("Weight");
  await page.getByLabel("Typ pytania").selectOption("number");
  await page.getByLabel("Wartość minimalna", { exact: true }).fill("10");
  await page.getByLabel("Wartość maksymalna", { exact: true }).fill("5");
  await page.getByLabel("Jednostki").fill("kg, lb");
  await page.getByRole("button", { name: "Dodaj pytanie" }).click();
  await expect(page.getByText("Pytanie dodane.")).toHaveCount(0);
  await page.getByLabel("Wartość minimalna", { exact: true }).fill("30");
  await page.getByLabel("Wartość maksymalna", { exact: true }).fill("250");
  await page.getByRole("button", { name: "Dodaj pytanie" }).click();
  await expect(page.getByText("Pytanie zostało dodane.")).toBeVisible();
  expect(saved[0]).toMatchObject({ kind: "number", min: 30, max: 250, units: ["kg", "lb"] });
});

test("administrator reorders questions by dragging a row", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "a1", identifier: "admin@centrum-koordynacji.pl", role: "administrator" }, next: { status: "completed", total_pages: 1 } },
  }));
  const make = (id: string, position: number) => ({
    id, page_id: "page-1", position, prompt: `Pytanie ${id}`, revision: 1, required: false, script: null,
    response_format: { kind: "text", max_length: 100 },
  });
  await page.route("**/api/admin/questions", (route) => route.fulfill({ json: [make("a", 1), make("b", 2), make("c", 3)] }));
  let savedOrder: string[] = [];
  await page.route("**/api/admin/questions/order", async (route) => {
    savedOrder = route.request().postDataJSON().question_ids;
    await route.fulfill({ json: savedOrder.map((id, index) => make(id, index + 1)) });
  });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Pytania" }).click();
  const rows = page.locator(".question-row");
  await rows.nth(2).dragTo(rows.nth(0), { targetPosition: { x: 40, y: 4 } });
  await expect(page.getByText("Kolejność pytań została zapisana.")).toBeVisible();
  expect(savedOrder).toEqual(["c", "a", "b"]);
  await expect(page.locator(".question-row-toggle")).toHaveText(["Pytanie c", "Pytanie a", "Pytanie b"]);
});
