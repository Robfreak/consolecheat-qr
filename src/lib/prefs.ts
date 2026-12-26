export const PREFS_KEY = "consolecheat-qr-v1";

export type Lang = "de" | "en";
export type Theme = "light" | "dark";

export type Prefs = {
  lang: Lang;
  theme: Theme;
};

export function isLang(value: unknown): value is Lang {
  return value === "de" || value === "en";
}

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

export function systemTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function defaultPrefs(): Prefs {
  return { lang: "de", theme: systemTheme() };
}

export function readPrefs(): Prefs {
  const fallback = defaultPrefs();
  if (typeof localStorage === "undefined") return fallback;

  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      lang: isLang(parsed.lang) ? parsed.lang : fallback.lang,
      theme: isTheme(parsed.theme) ? parsed.theme : fallback.theme,
    };
  } catch {
    return fallback;
  }
}

export function writePrefs(prefs: Prefs): void {
  localStorage.setItem(
    PREFS_KEY,
    JSON.stringify({ lang: prefs.lang, theme: prefs.theme }),
  );
}

export function clearPrefs(): void {
  localStorage.removeItem(PREFS_KEY);
}

export function applyDocumentPrefs(prefs: Prefs): void {
  document.documentElement.lang = prefs.lang;
  document.documentElement.dataset.theme = prefs.theme;
  document.documentElement.style.colorScheme = prefs.theme;
  const themeColor = prefs.theme === "light" ? "#f7f4ee" : "#07090e";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor);
}
