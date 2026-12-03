import { describe, it, expect } from "vitest";
import { fmtDate, fmtTime, initials, toneOf } from "./index.jsx";

describe("ui helpers", () => {
  it("fmtDate handles empty and valid dates", () => {
    expect(fmtDate(null)).toBe("—");
    expect(fmtDate("2025-03-05T00:00:00Z")).toMatch(/2025/);
  });
  it("fmtTime trims seconds", () => expect(fmtTime("09:30:00")).toBe("09:30"));
  it("initials", () => expect(initials("Noor ul Eman")).toBe("NU"));
  it("toneOf returns a string", () => expect(typeof (toneOf("Approved") ?? "")).toBe("string"));
});
