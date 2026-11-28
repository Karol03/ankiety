import { test, expect } from "@playwright/test";

test("participant sees mobile survey entry point", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
});

test("participant panel explains desktop viewport restriction", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await expect(page.getByText("Panel uczestnika jest dostępny wyłącznie na urządzeniach mobilnych.")).toBeVisible();
});

test("participant answers one question per screen and cannot go back", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    json: { account: { id: "p1", identifier: "p@example.test", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 1 } },
  }));
  const questions = [
    { id: "number", position: 1, prompt: "Age", response_format: { kind: "number" }, required: true, revision: 1 },
    { id: "choice", position: 2, prompt: "Choice", response_format: { kind: "choice", options: ["Yes", "No"] }, required: true, revision: 1 },
  ];
  let current = 0;
  const submitted: unknown[] = [];
  await page.route("**/api/survey/pages/page-1", async (route) => route.fulfill({
    json: { id: "page-1", position: 1, title: "About you", revision: 1, question_number: current + 1, total_questions: 2, questions: [questions[current]] },
  }));
  await page.route("**/api/survey/pages/page-1/submissions", async (route) => {
    submitted.push(route.request().postDataJSON().responses);
    current += 1;
    await route.fulfill({
      status: 201,
      json: { submission_id: "s1", submitted_page_id: "page-1", next: current < questions.length ? { kind: "survey_page", page_id: "page-1" } : { kind: "completed" } },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("E-mail", { exact: true }).fill("p@example.test");
  await page.getByLabel("Hasło").fill("Hasło123!");
  await page.getByRole("button", { name: "Zaloguj się" }).click();

  await expect(page.getByText("Pytanie 1 z 2")).toBeVisible();
  await expect(page.getByText("About you")).toHaveCount(0);
  await expect(page.getByLabel("Choice")).toHaveCount(0);
  await page.getByRole("button", { name: "Następne" }).click();
  await expect(page.getByText("Odpowiedź jest wymagana dla: Age")).toBeVisible();
  await page.getByLabel("Age").fill("42");
  await page.getByRole("button", { name: "Następne" }).click();

  await expect(page.getByText("Pytanie 2 z 2")).toBeVisible();
  await expect(page.getByLabel("Age")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Wstecz|Poprzednie/ })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Yes" })).not.toBeChecked();
  await page.getByText("Yes", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "Yes" })).toBeChecked();
  await page.getByRole("button", { name: "Następne" }).click();
  await expect(page.getByRole("heading", { name: "Dziękujemy za zaangażowanie" })).toBeVisible();
  expect(submitted).toEqual([[{ question_id: "number", value: 42 }], [{ question_id: "choice", value: "Yes" }]]);
});

test("participant can search and select one list-choose option", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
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
  await page.getByLabel("E-mail", { exact: true }).fill("p@example.test");
  await page.getByLabel("Hasło").fill("Hasło123!");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await page.getByLabel("Preference — wyszukiwanie").fill("be");
  await expect(page.getByLabel("Beta")).toBeVisible();
  await expect(page.getByLabel("Alpha")).toHaveCount(0);
  await page.getByLabel("Beta").check();
  await page.getByLabel("Preference — wyszukiwanie").fill("");
  await page.getByLabel("Gamma").check();
  await page.getByLabel("Beta").check();
  await page.getByRole("button", { name: "Następne" }).click();
  await expect(page.getByRole("heading", { name: "Dziękujemy za zaangażowanie" })).toBeVisible();
});

test("participant can reach and review list-choose options by keyboard", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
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
  await page.getByLabel("E-mail", { exact: true }).fill("p@example.test");
  await page.getByLabel("Hasło").fill("Hasło123!");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await page.getByLabel("Preference — wyszukiwanie").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Alpha")).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByLabel("Beta")).toBeChecked();
});

async function openNumberPage(page: import("@playwright/test").Page, format: object, onSubmit?: (payload: any) => void) {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({ status: 401, json: { message: "Uwierzytelnienie jest wymagane" } }));
  await page.route("**/api/auth/login", async (route) => route.fulfill({
    json: { account: { id: "p1", identifier: "p@example.test", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 1 } },
  }));
  await page.route("**/api/survey/pages/page-1", async (route) => route.fulfill({
    json: {
      id: "page-1", position: 1, title: "First page", revision: 1,
      questions: [{ id: "n", position: 1, prompt: "Amount", response_format: format, required: true, revision: 1 }],
    },
  }));
  await page.route("**/api/survey/pages/page-1/submissions", async (route) => {
    onSubmit?.(route.request().postDataJSON());
    await route.fulfill({ status: 201, json: { submission_id: "s1", submitted_page_id: "page-1", next: { kind: "completed" } } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("E-mail", { exact: true }).fill("p@example.test");
  await page.getByLabel("Hasło").fill("Hasło123!");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
}

test("participant sees unit, range error and inclusive bounds", async ({ page }) => {
  const payloads: any[] = [];
  await openNumberPage(page, { kind: "number", unit: "cm", units: ["cm"], min: 50, max: 250 }, (p) => payloads.push(p));
  await expect(page.getByText("cm", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Amount — jednostka")).toHaveCount(0);
  await page.getByRole("spinbutton").fill("20");
  await expect(page.locator(".field-error")).toContainText("Wpisz wartość od 50 do 250 cm");
  await page.getByRole("button", { name: "Następne" }).click();
  expect(payloads).toHaveLength(0);
  await page.getByRole("spinbutton").fill("250");
  await expect(page.locator(".field-error")).toHaveCount(0);
  await page.getByRole("button", { name: "Następne" }).click();
  await expect(page.getByRole("heading", { name: "Dziękujemy za zaangażowanie" })).toBeVisible();
  expect(payloads[0].responses).toEqual([{ question_id: "n", value: 250 }]);
});

test("participant can switch unit and submits value with unit", async ({ page }) => {
  const payloads: any[] = [];
  await openNumberPage(page, { kind: "number", units: ["seconds", "minutes"], min: 0, max: 60 }, (p) => payloads.push(p));
  await page.getByRole("spinbutton").fill("30");
  await page.getByLabel("Amount — jednostka").selectOption("minutes");
  await page.getByRole("button", { name: "Następne" }).click();
  await expect(page.getByRole("heading", { name: "Dziękujemy za zaangażowanie" })).toBeVisible();
  expect(payloads[0].responses).toEqual([{ question_id: "n", value: { value: 30, unit: "minutes" } }]);
});

test("participant answers scale, text and list questions with mobile controls", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "p1", identifier: "p@example.test", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 1 } },
  }));
  const questions = [
    { id: "s", position: 1, prompt: "Ocena", response_format: { kind: "scale", min: 1, max: 5, min_label: "Słabo", max_label: "Świetnie" }, required: true, revision: 1 },
    { id: "t", position: 2, prompt: "Uwagi", response_format: { kind: "text", max_length: 500 }, required: true, revision: 1 },
    { id: "l", position: 3, prompt: "Utwór", response_format: { kind: "list-choose", options: ["Toto - Africa", "Queen - Bohemian Rhapsody"] }, required: true, revision: 1 },
  ];
  let current = 0;
  const submitted: unknown[] = [];
  await page.route("**/api/survey/pages/page-1", async (route) => route.fulfill({
    json: { id: "page-1", position: 1, title: "x", revision: 1, question_number: current + 1, total_questions: 3, questions: [questions[current]] },
  }));
  await page.route("**/api/survey/pages/page-1/submissions", async (route) => {
    submitted.push(route.request().postDataJSON().responses[0].value);
    current += 1;
    await route.fulfill({ status: 201, json: { submission_id: "s1", submitted_page_id: "page-1", next: current < 3 ? { kind: "survey_page", page_id: "page-1" } : { kind: "completed" } } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  // Scale: horizontal points, min on the left, max on the right, labels below.
  const points = page.locator(".scale-point");
  await expect(points).toHaveCount(5);
  const first = await points.first().boundingBox();
  const last = await points.last().boundingBox();
  expect(first!.y).toBe(last!.y);
  expect(first!.x).toBeLessThan(last!.x);
  await expect(page.locator(".scale-labels span").first()).toHaveText("Słabo");
  await expect(page.locator(".scale-labels span").last()).toHaveText("Świetnie");
  await page.getByText("4", { exact: true }).click();
  await page.getByRole("button", { name: "Następne" }).click();

  // Text: multi-line, 5 rows, not resizable.
  const text = page.getByLabel("Uwagi");
  await expect(text).toHaveAttribute("rows", "5");
  expect(await text.evaluate((el) => getComputedStyle(el).resize)).toBe("none");
  await text.fill("Pierwsza linia\nDruga linia");
  await page.getByRole("button", { name: "Następne" }).click();

  // List: ✓ column appears only for the selected item.
  await expect(page.locator(".list-choose-check", { hasText: "✓" })).toHaveCount(0);
  await page.getByText("Toto - Africa").click();
  await expect(page.locator(".list-choose-option.is-selected .list-choose-check")).toHaveText("✓");
  await page.getByRole("button", { name: "Następne" }).click();

  await expect(page.getByRole("heading", { name: "Dziękujemy za zaangażowanie" })).toBeVisible();
  expect(submitted).toEqual([4, "Pierwsza linia\nDruga linia", "Toto - Africa"]);
});

test("list question without search shows all options and no search field", async ({ page }) => {
  await page.route("**/api/auth/csrf", async (route) => route.fulfill({ json: { csrf_token: "auth-token" } }));
  await page.route("**/api/auth/me", async (route) => route.fulfill({
    json: { account: { id: "p1", identifier: "p@example.test", role: "participant" }, next: { status: "in_progress", page_id: "page-1", total_pages: 1 } },
  }));
  await page.route("**/api/survey/pages/page-1", async (route) => route.fulfill({
    json: { id: "page-1", position: 1, title: "x", revision: 1, question_number: 1, total_questions: 1,
      questions: [{ id: "l", position: 1, prompt: "Utwór", response_format: { kind: "list-choose", options: ["A", "B", "C"], searchable: false }, required: true, revision: 1 }] },
  }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".list-choose-option")).toHaveCount(3);
  await expect(page.getByText("Wybierz jedno")).toBeVisible();
  await expect(page.getByLabel("Utwór — wyszukiwanie")).toHaveCount(0);
});
