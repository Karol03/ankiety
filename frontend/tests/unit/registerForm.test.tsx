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

async function submitForm(
  onRegister: (n: string, i: string, p: string) => Promise<void>,
  values: { name?: string; email?: string } = {},
) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<RegisterPage onRegister={onRegister} onBack={() => undefined} />);
  });
  const field = (label: string) => container.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
  await act(async () => {
    setValue(field("Imię"), values.name ?? "Anna");
    setValue(field("E-mail"), values.email ?? "anna@test.pl");
    setValue(field("Hasło"), "correct horse battery");
  });
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  return container;
}

describe("register form", () => {
  it("requires all three fields", async () => {
    const container = await submitForm(async () => undefined);
    for (const label of ["Imię", "E-mail", "Hasło"]) {
      expect(container.querySelector(`input[aria-label="${label}"]`)!.hasAttribute("required")).toBe(true);
    }
  });

  it("sends name, e-mail and password", async () => {
    const onRegister = vi.fn(async () => undefined);
    await submitForm(onRegister);
    expect(onRegister).toHaveBeenCalledWith("Anna", "anna@test.pl", "correct horse battery");
  });

  it.each([
    "To imię jest już w użyciu",
    "To imię jest już zajęte",
    "Ten adres e-mail jest już zarejestrowany",
    "Podane hasło jest już używane",
  ])("renders server message: %s", async (message) => {
    const container = await submitForm(async () => {
      throw new Error(message);
    });
    expect(container.querySelector('[role="alert"]')!.textContent).toBe(message);
  });

  it.each(["Anna Nowak", "Anna1", "Anna-Maria", " "])("rejects non-letter name %j without calling the server", async (name) => {
    const onRegister = vi.fn(async () => undefined);
    const container = await submitForm(onRegister, { name });
    expect(onRegister).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("Imię może zawierać tylko litery");
  });

  it("accepts Polish letters in the name", async () => {
    const onRegister = vi.fn(async () => undefined);
    await submitForm(onRegister, { name: "Żółć" });
    expect(onRegister).toHaveBeenCalled();
  });

  it.each(["anna", "anna@", "anna@test", "an na@test.pl", "anna..k@test.pl"])("rejects invalid e-mail %j without calling the server", async (email) => {
    const onRegister = vi.fn(async () => undefined);
    const container = await submitForm(onRegister, { email });
    expect(onRegister).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("Wpisz prawidłowy adres e-mail");
  });
});
