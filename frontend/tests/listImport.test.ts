import { describe, expect, it } from "vitest";
import { parseListChooseFile } from "../src/components/admin/listImport";

function textFile(name: string, content: string): File {
  return new File([content], name, { type: "text/plain" });
}

describe("list-choose text import", () => {
  it("normalizes line endings, BOM, whitespace, blanks, and preserves order", async () => {
    await expect(
      parseListChooseFile(textFile("options.TXT", "\uFEFF Alpha \r\n\r\nBeta\rGamma  ")),
    ).resolves.toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("rejects unsupported extensions and empty files", async () => {
    await expect(parseListChooseFile(textFile("options.csv", "Alpha"))).rejects.toThrow(
      "Plik musi mieć rozszerzenie .txt.",
    );
    await expect(parseListChooseFile(textFile("options.txt", " \r\n\n"))).rejects.toThrow(
      "Plik nie zawiera żadnych opcji.",
    );
  });

  it("rejects case-insensitive duplicates and oversized options", async () => {
    await expect(parseListChooseFile(textFile("options.txt", "Alpha\n alpha"))).rejects.toThrow(
      "Opcje listy muszą być unikalne.",
    );
    await expect(parseListChooseFile(textFile("options.txt", `${"x".repeat(257)}`))).rejects.toThrow(
      "Opcja może mieć najwyżej 256 znaków.",
    );
  });

  it("rejects more than the supported option count", async () => {
    const content = Array.from({ length: 10001 }, (_, index) => String(index)).join("\n");
    await expect(parseListChooseFile(textFile("options.txt", content))).rejects.toThrow(
      "Plik może zawierać najwyżej 10000 opcji.",
    );
  });

  it("rejects invalid UTF-8 content", async () => {
    const file = new File([new Uint8Array([0xc3, 0x28])], "options.txt");
    await expect(parseListChooseFile(file)).rejects.toThrow(
      "Nie można odczytać pliku jako tekstu UTF-8.",
    );
  });
});
