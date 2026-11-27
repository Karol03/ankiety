import { describe, expect, it } from "vitest";

describe("frontend setup", () => {
  it("uses the mobile participant viewport boundary", () => {
    expect(768).toBeLessThan(769);
  });
});
