import { renderToStaticMarkup } from "react-dom/server";
import LoginPage from "../../src/pages/auth/LoginPage";
import RegisterPage from "../../src/pages/auth/RegisterPage";
import { describe, expect, it } from "vitest";
import { expectNoPasswordRecoveryRoute } from "../testUtils";
import { csrfCookieName } from "../../src/services/apiClient";
import { isPanelRoute } from "../../src/App";

describe("authentication scope", () => {
  it("does not expose password recovery", () => {
    expectNoPasswordRecoveryRoute(["/auth/login", "/auth/register"]);
  });

  it("uses the unauthenticated CSRF cookie for auth mutations", () => {
    expect(csrfCookieName("/auth/register")).toBe("survey_auth_csrf");
    expect(csrfCookieName("/auth/login")).toBe("survey_auth_csrf");
    expect(csrfCookieName("/survey/progress")).toBe("survey_csrf");
  });

  it("recognizes the administrator panel route without treating other paths as panel access", () => {
    expect(isPanelRoute("/panel")).toBe(true);
    expect(isPanelRoute("/panel/participants")).toBe(true);
    expect(isPanelRoute("/")).toBe(false);
    expect(isPanelRoute("/panelist")).toBe(false);
  });
});

describe("registration closed state", () => {
  const message = "Nie chcemy Cię tutaj. Prosimy wyjść.";

  it("disables registration and shows the message on the register page", () => {
    const html = renderToStaticMarkup(<RegisterPage onRegister={async () => undefined} onBack={() => undefined} closedMessage={message} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Nie chcemy Cię tutaj. Prosimy wyjść.");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Utwórz konto<\/button>/);
  });

  it("requires a name and username on the register page", () => {
    const html = renderToStaticMarkup(<RegisterPage onRegister={async () => undefined} onBack={() => undefined} />);
    expect(html).toMatch(/<input[^>]*aria-label="Imię i nazwisko"[^>]*required/);
    expect(html).toMatch(/<input[^>]*aria-label="Nazwa użytkownika"[^>]*required/);
  });

  it("hides the register link and shows the message on the login page when closed", () => {
    const closed = renderToStaticMarkup(<LoginPage onLogin={async () => undefined} onRegister={() => undefined} registrationClosedMessage={message} />);
    expect(closed).not.toContain("Create an account");
    expect(closed).toContain("Prosimy wyjść.");
    const open = renderToStaticMarkup(<LoginPage onLogin={async () => undefined} onRegister={() => undefined} />);
    expect(open).toContain("Utwórz konto");
  });
});
