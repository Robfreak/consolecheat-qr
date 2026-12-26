import { describe, expect, it } from "vitest";
import { qrFilename, sanitizeFilenamePart } from "../src/lib/filename";

describe("filename sanitization", () => {
  it("builds qr-<domain> names from URLs", () => {
    expect(qrFilename("https://consolecheat.com", "png")).toBe("qr-consolecheat.com.png");
    expect(qrFilename("https://qr.consolecheat.com/path", "svg")).toBe(
      "qr-qr.consolecheat.com.svg",
    );
  });

  it("sanitizes unsafe characters and falls back when needed", () => {
    expect(sanitizeFilenamePart("Hello World!")).toBe("hello-world");
    expect(qrFilename("not a url", "png")).toBe("qr-not-a-url.png");
    expect(qrFilename("@@@", "svg")).toBe("qr-code.svg");
  });
});
