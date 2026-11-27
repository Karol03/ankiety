// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.fn();
vi.mock("../../src/services/apiClient", () => ({ api: (...args: unknown[]) => apiMock(...args) }));

import AdminQuestionsPage from "../../src/pages/admin/AdminQuestionsPage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const question = {
  id: "q-1", page_id: "page-1", position: 1, prompt: "Ulubiony kolor?",
  response_format: { kind: "text", max_length: 200 }, required: true, revision: 1,
};

async function renderPage() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  await act(async () => {
    createRoot(container).render(<AdminQuestionsPage />);
  });
  return container;
}

async function selectQuestion(container: HTMLElement, id: string) {
  const select = container.querySelector('select[aria-label="Istniejące pytanie"]') as HTMLSelectElement;
  await act(async () => {
    select.value = id;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function buttonByText(root: ParentNode, text: string) {
  return [...root.querySelectorAll("button")].find((b) => b.textContent === text) as HTMLButtonElement | undefined;
}

describe("deleting a question", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    apiMock.mockReset();
    apiMock.mockImplementation(async (path: string) => {
      if (path === "/admin/pages") return [{ id: "page-1", position: 1, title: "Strona", revision: 1 }];
      if (path === "/admin/questions") return [question];
      return undefined;
    });
  });

  it("shows the delete button only while editing an existing question", async () => {
    const container = await renderPage();
    expect(buttonByText(container, "Usuń pytanie")).toBeUndefined();
    await selectQuestion(container, "q-1");
    expect(buttonByText(container, "Usuń pytanie")).toBeDefined();
  });

  it("asks for confirmation, then deletes and removes the question from the list", async () => {
    const container = await renderPage();
    await selectQuestion(container, "q-1");
    await act(async () => buttonByText(container, "Usuń pytanie")!.click());

    const dialog = container.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain("Ulubiony kolor?");
    expect(apiMock).not.toHaveBeenCalledWith("/admin/questions/q-1", expect.anything());

    await act(async () => buttonByText(dialog, "Usuń pytanie")!.click());

    expect(apiMock).toHaveBeenCalledWith("/admin/questions/q-1", { method: "DELETE" });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelector('option[value="q-1"]')).toBeNull();
    expect(container.textContent).toContain("Pytanie zostało usunięte.");
  });

  it("cancel closes the dialog without deleting", async () => {
    const container = await renderPage();
    await selectQuestion(container, "q-1");
    await act(async () => buttonByText(container, "Usuń pytanie")!.click());
    await act(async () => buttonByText(container.querySelector('[role="dialog"]')!, "Anuluj")!.click());
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(apiMock).not.toHaveBeenCalledWith("/admin/questions/q-1", expect.anything());
    expect(container.querySelector('option[value="q-1"]')).not.toBeNull();
  });
});
