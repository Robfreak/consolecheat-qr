import { describe, expect, it } from "vitest";
import { generateQrMatrix, qrSvgMarkup } from "../src/lib/qr";
import { DEFAULT_URL } from "../src/lib/url";

describe("QR generation", () => {
  it("encodes the default URL as a square ISO matrix", () => {
    const qr = generateQrMatrix(DEFAULT_URL, "M");
    expect(qr.version).toBeGreaterThanOrEqual(1);
    expect(qr.size).toBe(17 + qr.version * 4);
    expect(qr.modules).toHaveLength(qr.size);
    expect(qr.modules[0]).toHaveLength(qr.size);
    expect(qr.modules[0]?.[0]).toBe(true);
  });

  it("grows the version when error correction increases", () => {
    const low = generateQrMatrix(DEFAULT_URL, "L");
    const high = generateQrMatrix(DEFAULT_URL, "H");
    expect(high.version).toBeGreaterThanOrEqual(low.version);
  });

  it("supports UTF-8 payloads", () => {
    const qr = generateQrMatrix("https://consolecheat.com/über", "Q");
    expect(qr.size).toBeGreaterThan(20);
  });

  it("emits crisp SVG markup with a quiet zone", () => {
    const qr = generateQrMatrix(DEFAULT_URL, "M");
    const svg = qrSvgMarkup({
      matrix: qr,
      margin: 4,
      foreground: "#000000",
      background: "#ffffff",
    });
    const dim = qr.size + 8;
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain(`viewBox="0 0 ${dim} ${dim}"`);
    expect(svg).toContain('fill="#000000"');
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain("<path ");
    expect(svg.startsWith("<svg ")).toBe(true);
  });
});
