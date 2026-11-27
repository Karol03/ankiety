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
