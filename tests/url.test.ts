import { describe, expect, it } from "vitest";
import {
  DEFAULT_URL,
  applyHttps,
  encodeTarget,
  extractHostname,
  hasProtocol,
  needsHttpsHelper,
  utf8ByteLength,
} from "../src/lib/url";

describe("URL normalization", () => {
  it("keeps the default URL unchanged", () => {
    expect(DEFAULT_URL).toBe("https://consolecheat.com");
    expect(applyHttps(DEFAULT_URL)).toBe(DEFAULT_URL);
    expect(needsHttpsHelper(DEFAULT_URL)).toBe(false);
  });

  it("detects a missing protocol and adds https", () => {
    expect(hasProtocol("consolecheat.com")).toBe(false);
    expect(needsHttpsHelper("  consolecheat.com/pfad  ")).toBe(true);
    expect(applyHttps("consolecheat.com/pfad")).toBe("https://consolecheat.com/pfad");
    expect(applyHttps("//consolecheat.com")).toBe("https://consolecheat.com");
  });

  it("does not rewrite URLs that already have a protocol", () => {
    expect(applyHttps("http://example.com")).toBe("http://example.com");
    expect(needsHttpsHelper("mailto:hi@example.com")).toBe(false);
  });

  it("trims encoded targets and counts UTF-8 bytes", () => {
    expect(encodeTarget("  https://consolecheat.com  ")).toBe("https://consolecheat.com");
    expect(utf8ByteLength("ä")).toBe(2);
    expect(extractHostname("consolecheat.com/tools")).toBe("consolecheat.com");
  });
});
