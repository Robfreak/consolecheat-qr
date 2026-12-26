import { extractHostname, trimInput } from "./url";

const FALLBACK_STEM = "code";

export function sanitizeFilenamePart(value: string): string {
  const cleaned = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "");

  return cleaned || FALLBACK_STEM;
}

export function qrFilename(value: string, extension: "png" | "svg"): string {
  const host = extractHostname(value);
  const stem = host
    ? sanitizeFilenamePart(host)
    : sanitizeFilenamePart(trimInput(value).slice(0, 48));
  return `qr-${stem}.${extension}`;
}
