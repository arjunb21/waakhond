import { PII_TYPES } from "@waakhond/detector";
import type { PiiType } from "@waakhond/detector";
import type { LanguageSetting } from "./i18n.ts";

/**
 * User settings. These are the ONLY thing Waakhond stores on disk
 * (chrome.storage.local): switches, never personal data.
 */
export interface Settings {
  /** Master switch. */
  enabled: boolean;
  /** Show the review panel before sending. When off, replacements happen silently. */
  preview: boolean;
  /** Per-type switches. */
  types: Record<PiiType, boolean>;
  /** UI and placeholder language; "auto" follows the browser. */
  language: LanguageSetting;
}

export const SETTINGS_KEY = "waakhond:settings";

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  enabled: true,
  preview: true,
  language: "auto",
  types: Object.fromEntries(PII_TYPES.map((t) => [t, true])) as Record<PiiType, boolean>,
});

/**
 * Turn whatever is in storage into valid settings. Storage could hold an old
 * format or have been edited, so every field is checked and defaults fill gaps.
 */
export function parseSettings(raw: unknown): Settings {
  const r = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const rawTypes = typeof r.types === "object" && r.types !== null ? (r.types as Record<string, unknown>) : {};
  const types = {} as Record<PiiType, boolean>;
  for (const t of PII_TYPES) {
    const v = rawTypes[t];
    types[t] = typeof v === "boolean" ? v : DEFAULT_SETTINGS.types[t];
  }
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : DEFAULT_SETTINGS.enabled,
    preview: typeof r.preview === "boolean" ? r.preview : DEFAULT_SETTINGS.preview,
    language: r.language === "en" || r.language === "nl" || r.language === "auto" ? r.language : DEFAULT_SETTINGS.language,
    types,
  };
}
