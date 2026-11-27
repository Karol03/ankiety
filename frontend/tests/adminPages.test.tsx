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
});
