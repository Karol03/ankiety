import { describe, expect, it } from "vitest";
import { pl, rangeLabel } from "../../src/i18n/pl";

describe("Polish system-copy contract", () => {
  const sourceFiles = import.meta.glob("../../src/**/*.{ts,tsx}", { eager: true, query: "?raw", import: "default" }) as Record<string, string>;

  it("defines Polish shared copy for participant and administrator surfaces", () => {
    const copy = [
      pl.common.back,
      pl.common.save,
      pl.auth.signIn,
      pl.auth.createAccount,
      pl.survey.submitAndContinue,
      pl.admin.panel,
      pl.state.unavailable,
    ];

    expect(copy).toEqual([
      "Wróć",
      "Zapisz",
      "Zaloguj się",
      "Utwórz konto",
      "Zapisz i kontynuuj",
      "Panel administracyjny",
      "Dane są tymczasowo niedostępne. Spróbuj ponownie.",
    ]);
  });

  it("formats response ranges without changing authored values", () => {
    expect(rangeLabel(1, 5)).toBe("od 1 do 5");
    expect(rangeLabel(1, null)).toBe("co najmniej 1");
    expect(rangeLabel(null, 5)).toBe("co najwyżej 5");
  });

  it("does not leave known English accessibility or status literals in source", () => {
    const source = Object.values(sourceFiles).join("\n");
    expect(source).not.toMatch(/aria-label=["']required["']/);
    expect(source).not.toMatch(/Request failed|>\s*Minimum\s*<| unit["'`]/);
    expect(source).not.toMatch(/>\s*(Save|Cancel|Delete|Edit|Loading|Submit and continue|Sign in|Create an account)\s*</);
  });
});
