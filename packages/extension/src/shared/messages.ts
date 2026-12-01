/** Messages between the popup and the content script in the active tab. */

export interface StatusRequest {
  kind: "waakhond:status";
}

export interface ForgetRequest {
  kind: "waakhond:forget";
}

export type PopupMessage = StatusRequest | ForgetRequest;

export interface StatusResponse {
  site: string;
  /** Distinct values currently held in this tab's memory. */
  remembered: number;
  /** Replacements made in this tab since it was loaded. */
  replaced: number;
}

export function isPopupMessage(value: unknown): value is PopupMessage {
  if (typeof value !== "object" || value === null) return false;
  const kind = (value as { kind?: unknown }).kind;
  return kind === "waakhond:status" || kind === "waakhond:forget";
}
