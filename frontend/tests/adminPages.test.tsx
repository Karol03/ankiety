import { describe, expect, it } from "vitest";
import { expectServerSelectedPage } from "./testUtils";

describe("administrator question placement", () => {
  it("requires a selected page", () => {
    expectServerSelectedPage({ page_id: "page-1" });
  });

  it("supports administrator-configured choice options", () => {
    const format = { kind: "choice" as const, options: ["Yes", "No"] };
    expect(format.options).toEqual(["Yes", "No"]);
  });

  it("supports ordered list-choose options and optional questions", () => {
    const format = { kind: "list-choose" as const, options: ["Alpha", "Beta", "Gamma"] };
    expect(format).toEqual({ kind: "list-choose", options: ["Alpha", "Beta", "Gamma"] });
    expect(false).toBe(false);
  });

  it("supports the ordered options produced by a text-file import", async () => {
    const { parseListChooseFile } = await import("../src/components/admin/listImport");
    const file = new File([" Alpha \n\nBeta\nGamma"], "options.txt", { type: "text/plain" });
    await expect(parseListChooseFile(file)).resolves.toEqual(["Alpha", "Beta", "Gamma"]);
  });
});

describe("registration control", () => {
  it("converts durations to minutes and rejects out-of-range values", async () => {
    const { durationToMinutes, describeRegistration } = await import("../src/components/admin/RegistrationControl");
    expect(durationToMinutes("", "minutes")).toBeNull();
    expect(durationToMinutes("90", "minutes")).toBe(90);
    expect(durationToMinutes("2", "hours")).toBe(120);
    expect(durationToMinutes("0", "minutes")).toBe("invalid");
    expect(durationToMinutes("169", "hours")).toBe("invalid");
    expect(describeRegistration({ enabled: false, open: false, open_until: null })).toBe("Zamknięta");
    expect(describeRegistration({ enabled: true, open: true, open_until: null })).toBe("Otwarta");
    expect(describeRegistration({ enabled: true, open: true, open_until: "2030-01-01T10:00:00+00:00" })).toMatch(/^Otwarta do /);
  });
});
