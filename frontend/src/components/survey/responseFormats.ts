import type { ResponseFormat } from "../../types/api";

export function inputType(format: ResponseFormat): "text" | "number" {
  return format.kind === "number" ? "number" : "text";
}

export function isMissing(value: unknown): boolean {
  return value === undefined || value === null || value === "";
}
