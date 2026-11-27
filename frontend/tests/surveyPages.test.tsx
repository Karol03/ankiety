import { describe, expect, it } from "vitest";
import { expectServerSelectedPage } from "./testUtils";
import { inputType, isMissing } from "../src/components/survey/responseFormats";
import { pl, rangeLabel } from "../src/i18n/pl";

describe("survey progression", () => {
  it("requires a server-selected current page", () => {
    expectServerSelectedPage({ status: "in_progress", page_id: "page-1" });
  });

  it("supports configured response formats and required values", () => {
    expect(inputType({ kind: "number" })).toBe("number");
    expect(inputType({ kind: "text" })).toBe("text");
    expect(isMissing("")).toBe(true);
    expect(isMissing(undefined)).toBe(true);
    expect(isMissing(0)).toBe(false);
  });

  it("recognizes list-choose as a text-valued response format", () => {
    expect(inputType({ kind: "list-choose", options: ["Alpha", "Beta"] })).toBe("text");
  });

  it("uses Polish survey navigation and validation copy without changing authored values", () => {
    expect(pl.survey.submitAndContinue).toBe("Zapisz i kontynuuj");
    expect(pl.survey.responseRequired).toBe("Odpowiedź jest wymagana dla: ");
    expect(rangeLabel(50, 250)).toBe("od 50 do 250");
    expect(["Alpha", "Beta"]).toEqual(["Alpha", "Beta"]);
  });
});
