// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.fn();
vi.mock("../../src/services/apiClient", () => ({ api: (...args: unknown[]) => apiMock(...args) }));

import AdminQuestionsPage from "../../src/pages/admin/AdminQuestionsPage";
import ParticipantProfile from "../../src/components/admin/ParticipantProfile";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const question = {
  id: "q-1", page_id: "page-1", position: 1, prompt: "Wiek?",
  response_format: { kind: "number" }, required: true, revision: 1, script: "print(answer)",
};

function setValue(element: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  setter.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

function buttonByText(root: ParentNode, text: string) {
  return [...root.querySelectorAll("button")].find((b) => b.textContent === text) as HTMLButtonElement;
}

describe("question script in the editor", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    apiMock.mockReset();
    apiMock.mockImplementation(async (path: string, init?: { body?: string }) => {
      if (path === "/admin/questions" && !init) return [question];
      return { ...question, ...JSON.parse(init!.body!), id: path === "/admin/questions" ? "q-2" : "q-1" };
    });
  });

  async function render() {
    const container = document.createElement("div");
    document.body.appendChild(container);
    await act(async () => createRoot(container).render(<AdminQuestionsPage />));
    return container;
  }

  it("marks questions with a script and loads the script for editing", async () => {
    const container = await render();
    expect(container.querySelector(".script-badge")?.textContent).toBe("Skrypt");
    await act(async () => (container.querySelector('button[aria-controls="question-editor-q-1"]') as HTMLButtonElement).click());
    const editor = container.querySelector('textarea[aria-label="Skrypt Python"]') as HTMLTextAreaElement;
    expect(editor.value).toBe("print(answer)");
  });

  it("sends the script when creating a question", async () => {
    const container = await render();
    await act(async () => buttonByText(container, "Nowe pytanie").click());
    await act(async () => setValue(container.querySelector('textarea[aria-label="Treść pytania"]') as HTMLTextAreaElement, "Imię?"));
    await act(async () => setValue(container.querySelector('textarea[aria-label="Skrypt Python"]') as HTMLTextAreaElement, "print(answer.upper())"));
    await act(async () => (container.querySelector("form.question-editor") as HTMLFormElement).requestSubmit());
    const [, init] = apiMock.mock.calls.find(([path, init]) => path === "/admin/questions" && init?.method === "POST")!;
    expect(JSON.parse(init.body)).toMatchObject({ prompt: "Imię?", script: "print(answer.upper())" });
  });
});

describe("script result in the participant profile", () => {
  it("shows output and errors of a script run, and nothing for answers without a script", () => {
    const base = { question_revision: 1, prompt: "P", response: "x", submitted_at: "t" };
    const html = renderToStaticMarkup(<ParticipantProfile profile={{
      id: "p", identifier: "p@x.pl", status: "active",
      responses: [
        { ...base, response_id: "r1", question_id: "q1", script_run: { status: "succeeded", output: "HELLO", error: "", started_at: "t", finished_at: "t" } },
        { ...base, response_id: "r2", question_id: "q2", script_run: { status: "failed", output: "", error: "RuntimeError: boom", started_at: "t", finished_at: "t" } },
        { ...base, response_id: "r3", question_id: "q3", script_run: null },
      ],
    }} />);
    expect(html).toContain("Skrypt wykonany");
    expect(html).toContain("HELLO");
    expect(html).toContain("Błąd skryptu");
    expect(html).toContain("RuntimeError: boom");
    expect(html.match(/class="script-run /g)).toHaveLength(2);
  });
});
