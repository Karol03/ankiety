// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "../../src/pages/auth/LoginPage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

async function submitLogin(onLogin: (i: string, p: string) => Promise<void>, email: string) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<LoginPage onLogin={onLogin} onRegister={() => undefined} />);
  });
  const field = (label: string) => container.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
  await act(async () => {
    setValue(field("E-mail"), email);
    setValue(field("Hasło"), "correct horse battery");
  });
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  return container;
}

describe("login form", () => {
  it("uses an e-mail field", async () => {
    const container = await submitLogin(async () => undefined, "anna@test.pl");
    const input = container.querySelector('input[aria-label="E-mail"]')!;
    expect(input.getAttribute("type")).toBe("email");
    expect(input.hasAttribute("required")).toBe(true);
  });

  it("sends a valid e-mail to the server", async () => {
    const onLogin = vi.fn(async () => undefined);
    await submitLogin(onLogin, "anna@test.pl");
    expect(onLogin).toHaveBeenCalledWith("anna@test.pl", "correct horse battery");
  });

  it.each(["anna", "anna@test", ""])("rejects %j without calling the server", async (email) => {
    const onLogin = vi.fn(async () => undefined);
    const container = await submitLogin(onLogin, email);
    expect(onLogin).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("Wpisz prawidłowy adres e-mail");
  });
});
