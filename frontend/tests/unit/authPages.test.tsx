import { describe, expect, it } from "vitest";
import { expectNoPasswordRecoveryRoute } from "../testUtils";
import { csrfCookieName } from "../../src/services/apiClient";

describe("authentication scope", () => {
  it("does not expose password recovery", () => {
    expectNoPasswordRecoveryRoute(["/auth/login", "/auth/register"]);
  });

  it("uses the unauthenticated CSRF cookie for auth mutations", () => {
    expect(csrfCookieName("/auth/register")).toBe("survey_auth_csrf");
    expect(csrfCookieName("/auth/login")).toBe("survey_auth_csrf");
    expect(csrfCookieName("/survey/progress")).toBe("survey_csrf");
  });
});
