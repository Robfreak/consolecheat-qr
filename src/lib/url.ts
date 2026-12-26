export const DEFAULT_URL = "https://consolecheat.com";

const PROTOCOL_RE = /^[a-zA-Z][a-zA-Z\d+.-]*:/;

export function trimInput(value: string): string {
  return value.trim();
}

export function hasProtocol(value: string): boolean {
  return PROTOCOL_RE.test(trimInput(value));
}

export function needsHttpsHelper(value: string): boolean {
  const trimmed = trimInput(value);
  return trimmed.length > 0 && !hasProtocol(trimmed);
}

export function applyHttps(value: string): string {
  const trimmed = trimInput(value);
  if (!trimmed) return trimmed;
  if (hasProtocol(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

export function encodeTarget(value: string): string {
  return trimInput(value);
}

export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function extractHostname(value: string): string | null {
  const trimmed = trimInput(value);
  if (!trimmed) return null;

  const candidates = hasProtocol(trimmed)
    ? [trimmed]
    : [`https://${trimmed.replace(/^\/+/, "")}`];

  for (const candidate of candidates) {
    try {
      const url = new URL(candidate);
      if (url.hostname) return url.hostname;
    } catch {
      // Try the next candidate.
    }
  }

  return null;
}
