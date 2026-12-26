import QRCode from "qrcode";
import { normalizeHexColor } from "./contrast";

export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";
export type QuietZone = 2 | 4 | 6;
export type PngResolution = 256 | 512 | 1024 | 2048;

export type QrMatrix = {
  size: number;
  version: number;
  modules: boolean[][];
};

export type QrRenderOptions = {
  matrix: QrMatrix;
  margin: QuietZone;
  foreground: string;
  background: string;
};

export const ERROR_LEVELS: ErrorCorrectionLevel[] = ["L", "M", "Q", "H"];
export const QUIET_ZONES: QuietZone[] = [2, 4, 6];
export const PNG_RESOLUTIONS: PngResolution[] = [256, 512, 1024, 2048];

export const COLOR_PRESETS = [
  { id: "classic", foreground: "#000000", background: "#ffffff" },
  { id: "navy", foreground: "#0b1f4b", background: "#ffffff" },
  { id: "slate", foreground: "#2f343a", background: "#f4efe6" },
  { id: "inverted", foreground: "#ffffff", background: "#000000" },
] as const;

export type ColorPresetId = (typeof COLOR_PRESETS)[number]["id"] | "custom";

export function generateQrMatrix(
  text: string,
  errorCorrectionLevel: ErrorCorrectionLevel,
): QrMatrix {
  const qr = QRCode.create(text, { errorCorrectionLevel });
  const size = qr.modules.size;
  const modules: boolean[][] = [];

  for (let y = 0; y < size; y += 1) {
    const row: boolean[] = [];
    for (let x = 0; x < size; x += 1) {
      row.push(Boolean(qr.modules.data[y * size + x]));
    }
    modules.push(row);
  }

  return {
    size,
    version: qr.version,
    modules,
  };
}

export function qrSvgMarkup(options: QrRenderOptions): string {
  const foreground = normalizeHexColor(options.foreground, "#000000");
  const background = normalizeHexColor(options.background, "#ffffff");
  const dim = options.matrix.size + options.margin * 2;
  let path = "";

  for (let y = 0; y < options.matrix.size; y += 1) {
    for (let x = 0; x < options.matrix.size; x += 1) {
      if (options.matrix.modules[y]?.[x]) {
        path += `M${x + options.margin} ${y + options.margin}h1v1h-1z`;
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${dim}" height="${dim}" shape-rendering="crispEdges" role="img">`,
    `<rect width="${dim}" height="${dim}" fill="${background}"/>`,
    `<path fill="${foreground}" d="${path}"/>`,
    `</svg>`,
  ].join("");
}

export function drawQrToCanvas(
  canvas: HTMLCanvasElement,
  options: QrRenderOptions,
  pixelSize: number,
): void {
  const foreground = normalizeHexColor(options.foreground, "#000000");
  const background = normalizeHexColor(options.background, "#ffffff");
  const dim = options.matrix.size + options.margin * 2;
  const size = Math.max(1, Math.round(pixelSize));

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable");
  }

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = foreground;

  for (let y = 0; y < options.matrix.size; y += 1) {
    for (let x = 0; x < options.matrix.size; x += 1) {
      if (!options.matrix.modules[y]?.[x]) continue;
      const x0 = Math.round(((x + options.margin) * size) / dim);
      const y0 = Math.round(((y + options.margin) * size) / dim);
      const x1 = Math.round(((x + options.margin + 1) * size) / dim);
      const y1 = Math.round(((y + options.margin + 1) * size) / dim);
      ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    }
  }
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("PNG export failed"));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, type: string): void {
  downloadBlob(new Blob([text], { type }), filename);
}

export function canCopyPng(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof ClipboardItem !== "undefined" &&
    typeof navigator.clipboard?.write === "function"
  );
}

export async function copyPngBlob(blob: Blob): Promise<void> {
  if (!canCopyPng()) {
    throw new Error("clipboard-unavailable");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}
