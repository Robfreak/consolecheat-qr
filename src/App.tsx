import { useEffect, useId, useMemo, useRef, useState } from "react";
import { t, type StringKey } from "./i18n";
import { hasLowScanContrast, normalizeHexColor } from "./lib/contrast";
import { qrFilename } from "./lib/filename";
import {
  applyDocumentPrefs,
  clearPrefs,
  defaultPrefs,
  readPrefs,
  writePrefs,
  type Lang,
  type Prefs,
  type Theme,
} from "./lib/prefs";
import {
  COLOR_PRESETS,
  ERROR_LEVELS,
  PNG_RESOLUTIONS,
  QUIET_ZONES,
  canCopyPng,
  canvasToPngBlob,
  copyPngBlob,
  downloadBlob,
  downloadText,
  drawQrToCanvas,
  generateQrMatrix,
  qrSvgMarkup,
  type ColorPresetId,
  type ErrorCorrectionLevel,
  type PngResolution,
  type QuietZone,
} from "./lib/qr";
import {
  DEFAULT_URL,
  applyHttps,
  encodeTarget,
  needsHttpsHelper,
  utf8ByteLength,
} from "./lib/url";

type DialogKind = "privacy" | "imprint" | null;
type StatusKind = "ok" | "warn" | "bad" | null;

const PRESET_LABEL: Record<(typeof COLOR_PRESETS)[number]["id"], "presetClassic" | "presetNavy" | "presetSlate" | "presetInverted"> = {
  classic: "presetClassic",
  navy: "presetNavy",
  slate: "presetSlate",
  inverted: "presetInverted",
};

function matchPreset(foreground: string, background: string): ColorPresetId {
  const fg = normalizeHexColor(foreground, "#000000");
  const bg = normalizeHexColor(background, "#ffffff");
  const found = COLOR_PRESETS.find(
    (preset) => preset.foreground === fg && preset.background === bg,
  );
  return found?.id ?? "custom";
}

export default function App() {
  const urlId = useId();
  const dialogTitleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [prefs, setPrefs] = useState<Prefs>(() =>
    typeof window === "undefined" ? { lang: "de", theme: "dark" } : readPrefs(),
  );
  const [url, setUrl] = useState(DEFAULT_URL);
  const [ecc, setEcc] = useState<ErrorCorrectionLevel>("M");
  const [resolution, setResolution] = useState<PngResolution>(1024);
  const [margin, setMargin] = useState<QuietZone>(4);
  const [foreground, setForeground] = useState("#000000");
  const [background, setBackground] = useState("#ffffff");
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string }>({
    kind: null,
    text: "",
  });

  const lang = prefs.lang;
  const encoded = encodeTarget(url);
  const showHttps = needsHttpsHelper(url);
  const pngName = qrFilename(encoded || DEFAULT_URL, "png");
  const svgName = qrFilename(encoded || DEFAULT_URL, "svg");
  const lowContrast = hasLowScanContrast(foreground, background);
  const preset = matchPreset(foreground, background);

  const generated = useMemo(() => {
    if (!encoded) return { matrix: null, error: false };
    try {
      return { matrix: generateQrMatrix(encoded, ecc), error: false };
    } catch {
      return { matrix: null, error: true };
    }
  }, [encoded, ecc]);

  const svg = generated.matrix
    ? qrSvgMarkup({
        matrix: generated.matrix,
        margin,
        foreground,
        background,
      })
    : "";

  useEffect(() => {
    applyDocumentPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialog(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  useEffect(() => {
    if (!status.text) return;
    const timer = window.setTimeout(() => setStatus({ kind: null, text: "" }), 4000);
    return () => window.clearTimeout(timer);
  }, [status]);

  function updatePrefs(patch: Partial<Prefs>) {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      writePrefs(next);
      return next;
    });
  }

  function commitUrl(next: string) {
    setUrl(next);
  }

  function handleEnter() {
    if (needsHttpsHelper(url)) {
      commitUrl(applyHttps(url));
    }
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        commitUrl(text.trim());
        inputRef.current?.focus();
      }
    } catch {
      inputRef.current?.focus();
    }
  }

  async function renderPngBlob(): Promise<Blob> {
    if (!generated.matrix) throw new Error("no-qr");
    const canvas = canvasRef.current ?? document.createElement("canvas");
    drawQrToCanvas(
      canvas,
      { matrix: generated.matrix, margin, foreground, background },
      resolution,
    );
    return canvasToPngBlob(canvas);
  }

  async function handleDownloadPng() {
    try {
      const blob = await renderPngBlob();
      downloadBlob(blob, pngName);
    } catch {
      setStatus({ kind: "bad", text: t(lang, "previewError") });
    }
  }

  function handleDownloadSvg() {
    if (!svg) return;
    downloadText(svg, svgName, "image/svg+xml;charset=utf-8");
  }

  async function handleCopyPng() {
    if (!canCopyPng()) {
      setStatus({ kind: "warn", text: t(lang, "copyUnavailable") });
      return;
    }
    try {
      const blob = await renderPngBlob();
      await copyPngBlob(blob);
      setStatus({ kind: "ok", text: t(lang, "copied") });
    } catch {
      setStatus({ kind: "bad", text: t(lang, "copyFailed") });
    }
  }

  function handleResetPrefs() {
    clearPrefs();
    const next = defaultPrefs();
    setPrefs(next);
    applyDocumentPrefs(next);
    setStatus({ kind: "ok", text: t(lang, "resetDone") });
  }

  const detailsReady = Boolean(generated.matrix);

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="https://consolecheat.com">
          <span className="brand-mark" aria-hidden="true" />
          <span>consolecheat</span>
        </a>
        <div className="topbar-actions">
          <div className="seg" role="group" aria-label={t(lang, "language")}>
            {(["de", "en"] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                className={lang === code ? "is-on" : ""}
                aria-pressed={lang === code}
                onClick={() => updatePrefs({ lang: code })}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t(lang, "theme")}>
            {(["light", "dark"] as Theme[]).map((theme) => (
              <button
                key={theme}
                type="button"
                className={prefs.theme === theme ? "is-on" : ""}
                aria-pressed={prefs.theme === theme}
                onClick={() => updatePrefs({ theme })}
              >
                {theme === "light" ? t(lang, "themeLight") : t(lang, "themeDark")}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="intro">
          <p className="eyebrow">qr.consolecheat.com</p>
          <h1>{t(lang, "title")}</h1>
          <p className="lede">{t(lang, "subtitle")}</p>
        </section>

        <section className="panel input-panel">
          <label className="field-label" htmlFor={urlId}>
            {t(lang, "urlLabel")}
          </label>
          <div className="url-row">
            <input
              ref={inputRef}
              id={urlId}
              className="url-input"
              type="text"
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={url}
              placeholder={t(lang, "urlPlaceholder")}
              onChange={(event) => commitUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleEnter();
                }
              }}
              onPaste={(event) => {
                const text = event.clipboardData.getData("text");
                if (text) {
                  event.preventDefault();
                  commitUrl(text.trim());
                }
              }}
            />
            {showHttps ? (
              <button
                type="button"
                className="btn"
                title={t(lang, "httpsHelperHint")}
                onClick={() => commitUrl(applyHttps(url))}
              >
                {t(lang, "httpsHelper")}
              </button>
            ) : null}
            <button type="button" className="btn" onClick={() => void handlePaste()}>
              {t(lang, "paste")}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                commitUrl("");
                inputRef.current?.focus();
              }}
            >
              {t(lang, "clear")}
            </button>
          </div>
        </section>

        <div className="workspace">
          <section className="panel preview-panel">
            <div className="panel-head">
              <h2>{t(lang, "preview")}</h2>
            </div>
            <div
              className="qr-stage"
              style={{ background: generated.matrix ? background : undefined }}
            >
              {svg ? (
                <div
                  className="qr-svg"
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              ) : (
                <p className="empty-preview">
                  {generated.error ? t(lang, "previewError") : t(lang, "previewEmpty")}
                </p>
              )}
            </div>
            {lowContrast && generated.matrix ? (
              <p className="warn" role="status">
                {t(lang, "contrastWarning")}
              </p>
            ) : null}
            <div className="download-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!generated.matrix}
                onClick={() => void handleDownloadPng()}
              >
                {t(lang, "downloadPng")}
              </button>
              <button
                type="button"
                className="btn"
                disabled={!generated.matrix}
                onClick={handleDownloadSvg}
              >
                {t(lang, "downloadSvg")}
              </button>
              <button
                type="button"
                className="btn"
                disabled={!generated.matrix}
                onClick={() => void handleCopyPng()}
              >
                {t(lang, "copyPng")}
              </button>
            </div>
            {dialog ? null : (
              <p className={`status ${status.kind ?? ""}`} aria-live="polite">
                {status.text}
              </p>
            )}
            <canvas ref={canvasRef} className="sr-canvas" aria-hidden="true" />
          </section>

          <section className="panel controls-panel">
            <fieldset>
              <legend>{t(lang, "errorCorrection")}</legend>
              <div className="chip-row">
                {ERROR_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`chip ${ecc === level ? "is-on" : ""}`}
                    aria-pressed={ecc === level}
                    onClick={() => setEcc(level)}
                  >
                    {t(lang, `ecc${level}` as StringKey)}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>{t(lang, "pngResolution")}</legend>
              <div className="chip-row">
                {PNG_RESOLUTIONS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={`chip ${resolution === size ? "is-on" : ""}`}
                    aria-pressed={resolution === size}
                    onClick={() => setResolution(size)}
                  >
                    {size} px
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>{t(lang, "quietZone")}</legend>
              <div className="chip-row">
                {QUIET_ZONES.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    className={`chip ${margin === zone ? "is-on" : ""}`}
                    aria-pressed={margin === zone}
                    onClick={() => setMargin(zone)}
                  >
                    {zone} {t(lang, "modules")}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>{t(lang, "colors")}</legend>
              <div className="preset-row">
                {COLOR_PRESETS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`preset ${preset === item.id ? "is-on" : ""}`}
                    aria-pressed={preset === item.id}
                    onClick={() => {
                      setForeground(item.foreground);
                      setBackground(item.background);
                    }}
                  >
                    <span
                      className="swatch"
                      style={{
                        background: item.background,
                        boxShadow: `inset 0 0 0 7px ${item.foreground}`,
                      }}
                    />
                    {t(lang, PRESET_LABEL[item.id])}
                  </button>
                ))}
              </div>
              <div className="color-row">
                <label>
                  {t(lang, "foreground")}
                  <span className="color-inputs">
                    <input
                      type="color"
                      value={normalizeHexColor(foreground, "#000000")}
                      onChange={(event) => setForeground(event.target.value)}
                    />
                    <input
                      type="text"
                      value={foreground}
                      spellCheck={false}
                      onChange={(event) => setForeground(event.target.value)}
                      onBlur={() =>
                        setForeground(normalizeHexColor(foreground, "#000000"))
                      }
                    />
                  </span>
                </label>
                <label>
                  {t(lang, "background")}
                  <span className="color-inputs">
                    <input
                      type="color"
                      value={normalizeHexColor(background, "#ffffff")}
                      onChange={(event) => setBackground(event.target.value)}
                    />
                    <input
                      type="text"
                      value={background}
                      spellCheck={false}
                      onChange={(event) => setBackground(event.target.value)}
                      onBlur={() =>
                        setBackground(normalizeHexColor(background, "#ffffff"))
                      }
                    />
                  </span>
                </label>
              </div>
            </fieldset>
          </section>
        </div>

        <section className="panel details-panel">
          <h2>{t(lang, "details")}</h2>
          <dl className="details">
            <div>
              <dt>{t(lang, "encodedUrl")}</dt>
              <dd>{encoded || t(lang, "emptyValue")}</dd>
            </div>
            <div>
              <dt>{t(lang, "qrVersion")}</dt>
              <dd>
                {detailsReady && generated.matrix
                  ? `${generated.matrix.version} · ${generated.matrix.size}×${generated.matrix.size}`
                  : t(lang, "emptyValue")}
              </dd>
            </div>
            <div>
              <dt>{t(lang, "matrixSize")}</dt>
              <dd>
                {detailsReady && generated.matrix
                  ? `${generated.matrix.size + margin * 2}×${generated.matrix.size + margin * 2}`
                  : t(lang, "emptyValue")}
              </dd>
            </div>
            <div>
              <dt>{t(lang, "byteLength")}</dt>
              <dd>{encoded ? utf8ByteLength(encoded) : t(lang, "emptyValue")}</dd>
            </div>
            <div>
              <dt>{t(lang, "filename")}</dt>
              <dd>
                {pngName} · {svgName}
              </dd>
            </div>
          </dl>
        </section>
      </main>

      <footer className="footer">
        <p>{t(lang, "footerNote")}</p>
        <div className="footer-links">
          <button type="button" className="linkish" onClick={() => setDialog("privacy")}>
            {t(lang, "privacy")}
          </button>
          <button type="button" className="linkish" onClick={() => setDialog("imprint")}>
            {t(lang, "imprint")}
          </button>
        </div>
      </footer>

      {dialog ? (
        <div className="modal-backdrop" onClick={() => setDialog(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <h2 id={dialogTitleId}>
                {dialog === "privacy" ? t(lang, "privacyTitle") : t(lang, "imprintTitle")}
              </h2>
              <button type="button" className="btn" onClick={() => setDialog(null)}>
                {t(lang, "close")}
              </button>
            </div>
            {dialog === "privacy" ? (
              <div className="modal-body">
                <p>{t(lang, "privacyLead")}</p>
                <h3>{t(lang, "privacyLocalTitle")}</h3>
                <p>{t(lang, "privacyLocal")}</p>
                <h3>{t(lang, "privacyStorageTitle")}</h3>
                <p>{t(lang, "privacyStorage")}</p>
                <button type="button" className="btn" onClick={handleResetPrefs}>
                  {t(lang, "resetPrefs")}
                </button>
                {status.text ? (
                  <p className={`status ${status.kind ?? ""}`} aria-live="polite">
                    {status.text}
                  </p>
                ) : null}
                <h3>{t(lang, "privacyHostTitle")}</h3>
                <p>{t(lang, "privacyHost")}</p>
                <h3>{t(lang, "privacyRightsTitle")}</h3>
                <p>{t(lang, "privacyRights")}</p>
              </div>
            ) : (
              <div className="modal-body">
                <p>{t(lang, "imprintBody")}</p>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
