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
  const message = "We don't want you here. Get out of here.";

  it("disables registration and shows the message on the register page", () => {
    const html = renderToStaticMarkup(<RegisterPage onRegister={async () => undefined} onBack={() => undefined} closedMessage={message} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("We don&#x27;t want you here. Get out of here.");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Register<\/button>/);
  });

  it("requires a name and username on the register page", () => {
    const html = renderToStaticMarkup(<RegisterPage onRegister={async () => undefined} onBack={() => undefined} />);
    expect(html).toMatch(/<input[^>]*aria-label="Name"[^>]*required/);
    expect(html).toMatch(/<input[^>]*aria-label="Username"[^>]*required/);
  });

  it("hides the register link and shows the message on the login page when closed", () => {
    const closed = renderToStaticMarkup(<LoginPage onLogin={async () => undefined} onRegister={() => undefined} registrationClosedMessage={message} />);
    expect(closed).not.toContain("Create an account");
    expect(closed).toContain("Get out of here.");
    const open = renderToStaticMarkup(<LoginPage onLogin={async () => undefined} onRegister={() => undefined} />);
    expect(open).toContain("Create an account");
  });
});
