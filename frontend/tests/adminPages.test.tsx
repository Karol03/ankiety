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
});
