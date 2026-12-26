import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  hasLowScanContrast,
  normalizeHexColor,
  parseHexColor,
} from "../src/lib/contrast";

describe("contrast calculation", () => {
  it("parses short and long hex colors", () => {
    expect(parseHexColor("#000")).toEqual({ r: 0, g: 0, b: 0 });
    expect(normalizeHexColor("fff", "#000000")).toBe("#ffffff");
    expect(parseHexColor("nope")).toBeNull();
  });

  it("reports high contrast for black on white", () => {
    const ratio = contrastRatio("#000000", "#ffffff");
    expect(ratio).toBeGreaterThan(20);
    expect(hasLowScanContrast("#000000", "#ffffff")).toBe(false);
  });

  it("warns when foreground and background are too similar", () => {
    expect(hasLowScanContrast("#777777", "#888888")).toBe(true);
    expect(hasLowScanContrast("#ffffff", "#ffffff")).toBe(true);
  });
});
