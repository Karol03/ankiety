// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import RegisterPage from "../../src/pages/auth/RegisterPage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

async function submitForm(onRegister: (n: string, i: string, p: string) => Promise<void>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<RegisterPage onRegister={onRegister} onBack={() => undefined} />);
  });
  const field = (label: string) => container.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
  await act(async () => {
    setValue(field("Name"), "Anna");
    setValue(field("Username"), "anna1");
    setValue(field("Password"), "correct horse battery");
  });
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  return container;
}

describe("register form", () => {
  it("requires all three fields", async () => {
    const container = await submitForm(async () => undefined);
    for (const label of ["Name", "Username", "Password"]) {
      expect(container.querySelector(`input[aria-label="${label}"]`)!.hasAttribute("required")).toBe(true);
    }
  });

  it("sends name, username and password", async () => {
    const onRegister = vi.fn(async () => undefined);
    await submitForm(onRegister);
    expect(onRegister).toHaveBeenCalledWith("Anna", "anna1", "correct horse battery");
  });

  it.each([
    "Please enter a valid name",
    "This name already exists",
    "This username is already registered",
    "The provided password is already in use",
  ])("renders server message: %s", async (message) => {
    const container = await submitForm(async () => {
      throw new Error(message);
    });
    expect(container.querySelector('[role="alert"]')!.textContent).toBe(message);
  });
});
