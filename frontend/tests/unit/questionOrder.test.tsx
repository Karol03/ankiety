// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.fn();
vi.mock("../../src/services/apiClient", () => ({ api: (...args: unknown[]) => apiMock(...args) }));

import AdminQuestionsPage from "../../src/pages/admin/AdminQuestionsPage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const make = (id: string, position: number) => ({
  id, page_id: "page-1", position, prompt: `Pytanie ${id}`,
  response_format: { kind: "text", max_length: 100 }, required: false, revision: 1, script: null,
});
const initial = [make("a", 1), make("b", 2), make("c", 3)];

async function render() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  await act(async () => createRoot(container).render(<AdminQuestionsPage />));
  return container;
}

const prompts = (container: HTMLElement) =>
  [...container.querySelectorAll(".question-row-toggle")].map((button) => button.textContent);
const button = (container: HTMLElement, label: string) =>
  container.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

describe("question order", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    apiMock.mockReset();
  });

  it("moves a question with the arrow buttons and saves the full order", async () => {
    apiMock.mockImplementation(async (path: string, init?: { body?: string }) => {
      if (path === "/admin/questions") return initial;
      const ids: string[] = JSON.parse(init!.body!).question_ids;
      return ids.map((id, index) => make(id, index + 1));
    });
    const container = await render();
    expect(button(container, "Przenieś wyżej: Pytanie a").disabled).toBe(true);
    expect(button(container, "Przenieś niżej: Pytanie c").disabled).toBe(true);

    await act(async () => button(container, "Przenieś niżej: Pytanie a").click());

    expect(apiMock).toHaveBeenCalledWith("/admin/questions/order", { method: "PUT", body: JSON.stringify({ question_ids: ["b", "a", "c"] }) });
    expect(prompts(container)).toEqual(["Pytanie b", "Pytanie a", "Pytanie c"]);
    expect(container.textContent).toContain("Kolejność pytań została zapisana.");
  });

  it("restores the previous order when saving fails", async () => {
    apiMock.mockImplementation(async (path: string) => {
      if (path === "/admin/questions") return initial;
      throw new Error("Kolejność musi zawierać każde pytanie dokładnie raz. Odśwież listę pytań");
    });
    const container = await render();
    await act(async () => button(container, "Przenieś wyżej: Pytanie c").click());
    expect(prompts(container)).toEqual(["Pytanie a", "Pytanie b", "Pytanie c"]);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Kolejność musi zawierać");
  });
});
