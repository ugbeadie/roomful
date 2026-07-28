import { describe, expect, it } from "vitest";
import { formatNaira, parseNaira } from "./money";

describe("formatNaira", () => {
  it("uses the naira symbol rather than the currency code", () => {
    expect(formatNaira(180000)).toContain("₦");
    expect(formatNaira(180000)).not.toContain("NGN");
  });

  it("separates thousands", () => {
    expect(formatNaira(1284000)).toBe("₦1,284,000");
  });

  it("never shows kobo", () => {
    expect(formatNaira(180000)).not.toContain(".");
  });

  it("formats zero", () => {
    expect(formatNaira(0)).toBe("₦0");
  });
});

describe("parseNaira", () => {
  it("reads back its own formatted output", () => {
    expect(parseNaira("₦180,000")).toBe(180000);
  });

  it("accepts plain digits", () => {
    expect(parseNaira("180000")).toBe(180000);
  });

  it("rounds decimals to whole naira", () => {
    expect(parseNaira("180.50")).toBe(181);
    expect(parseNaira("180.20")).toBe(180);
  });

  it("returns 0 rather than NaN for empty or unusable input", () => {
    expect(parseNaira("")).toBe(0);
    expect(parseNaira("   ")).toBe(0);
    expect(parseNaira("abc")).toBe(0);
    expect(parseNaira("₦")).toBe(0);
  });
});

describe("round trip", () => {
  // The pair has to survive a value going out to the screen and back into an
  // input. Breaking either function alone breaks this.
  it.each([0, 45000, 180000, 1284000, 14280000])("survives %i", (value) => {
    expect(parseNaira(formatNaira(value))).toBe(value);
  });
});

describe("totals stay exact", () => {
  // The reason values are whole naira integers: summing them can't drift.
  it("sums a room without floating point error", () => {
    const items = [180000, 95000, 420000, 260000, 310000, 125000];
    expect(items.reduce((sum, v) => sum + v, 0)).toBe(1390000);
  });
});
