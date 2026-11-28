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
  const message = "Rejestracja zostanie włączona niebawem. Zostańcie z nami!";

  it("disables registration and shows the message on the register page", () => {
    const html = renderToStaticMarkup(<RegisterPage onRegister={async () => undefined} onBack={() => undefined} closedMessage={message} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Rejestracja zostanie włączona niebawem. Zostańcie z nami!");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Utwórz konto<\/button>/);
  });

  it("requires a name and e-mail on the register page", () => {
    const html = renderToStaticMarkup(<RegisterPage onRegister={async () => undefined} onBack={() => undefined} />);
    expect(html).toMatch(/<input[^>]*aria-label="Imię"[^>]*required/);
    expect(html).toMatch(/<input[^>]*aria-label="E-mail"[^>]*required/);
  });

  it("keeps the register link and shows the message on the login page after a closed attempt", () => {
    const closed = renderToStaticMarkup(<LoginPage onLogin={async () => undefined} onRegister={() => undefined} registrationClosedMessage={message} />);
    expect(closed).toContain("Utwórz konto");
    expect(closed).toContain("nawet nie próbuj..");
    const open = renderToStaticMarkup(<LoginPage onLogin={async () => undefined} onRegister={() => undefined} />);
    expect(open).toContain("Utwórz konto");
  });
});
