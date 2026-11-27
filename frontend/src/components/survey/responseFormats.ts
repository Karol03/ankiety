import type { ResponseFormat } from "../../types/api";

export function inputType(format: ResponseFormat): "text" | "number" {
  return format.kind === "number" ? "number" : "text";
}

export type NumberAnswer = { value: number; unit: string };

export function numberFormatPayload(unitsText: string, minText: string, maxText: string) {
  const units = unitsText.split(",").map((unit) => unit.trim()).filter(Boolean);
  const min = minText.trim() === "" ? null : Number(minText);
  const max = maxText.trim() === "" ? null : Number(maxText);
  if (min !== null && max !== null && min > max) throw new Error("Minimum liczbowe nie może przekraczać maksimum");
  return {
    kind: "number" as const,
    ...(units.length ? { units, unit: units[0] } : { unit: null }),
    ...(min !== null ? { min } : {}),
    ...(max !== null ? { max } : {}),
  };
}

export function numberUnits(format: ResponseFormat): string[] {
  if (format.kind !== "number") return [];
  if (format.units?.length) return format.units;
  return format.unit ? [format.unit] : [];
}

export function numberRangeError(format: ResponseFormat, value: unknown, unit: string): string {
  if (format.kind !== "number" || typeof value !== "number") return "";
  const { min, max } = format;
  const below = min != null && value < min;
  const above = max != null && value > max;
  if (!below && !above) return "";
  const range = min != null && max != null ? `od ${min} do ${max}` : min != null ? `co najmniej ${min}` : `co najwyżej ${max}`;
  return `Wpisz wartość ${range}${unit ? ` ${unit}` : ""}`;
}

export function formatNumberAnswer(value: unknown, fallbackUnit?: string | null): string {
  if (value && typeof value === "object" && "value" in value) {
    const answer = value as NumberAnswer;
    return `${answer.value} ${answer.unit}`;
  }
  return fallbackUnit ? `${value} ${fallbackUnit}` : String(value);
}

export function isMissing(value: unknown): boolean {
  return value === undefined || value === null || value === "" || (typeof value === "object" && value !== null && (value as { value?: unknown }).value === undefined);
}
