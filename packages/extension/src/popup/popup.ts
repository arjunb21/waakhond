import { PII_TYPES, PLACEHOLDER_LABELS } from "@waakhond/detector";
import type { PiiType } from "@waakhond/detector";
import { resolveLanguage, STRINGS } from "../shared/i18n.ts";
import type { Language, Strings } from "../shared/i18n.ts";
import type { PopupMessage, StatusResponse } from "../shared/messages.ts";
import { parseSettings, SETTINGS_KEY } from "../shared/settings.ts";
import type { Settings } from "../shared/settings.ts";

/** The toolbar popup: switches and language (stored), and this tab's status (asked from the content script). */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let settings: Settings;
let status: StatusResponse | undefined;
let checked = false;

const language = (): Language => resolveLanguage(settings.language, navigator.language);
const t = (): Strings => STRINGS[language()];

async function load(): Promise<Settings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return parseSettings(stored[SETTINGS_KEY]);
}

async function save(): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

async function askTab(message: PopupMessage): Promise<StatusResponse | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return undefined;
  try {
    return (await chrome.tabs.sendMessage(tab.id, message)) as StatusResponse | undefined;
  } catch {
    return undefined; // no Waakhond content script on this page
  }
}

/** Put every text in the current language. Called on load and whenever the language changes. */
function render(): void {
  const s = t();
  document.documentElement.lang = language();
  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = el.dataset.i18n as keyof Strings["popup"];
    const value = s.popup[key];
    if (typeof value === "string") el.textContent = value;
  }
  $("enabled-wrap").title = s.popup.masterTitle;

  for (const input of document.querySelectorAll<HTMLInputElement>('input[name="lang"]')) {
    input.checked = input.value === language();
  }

  document.body.classList.toggle("disabled", !settings.enabled);
  const state = $("state");
  state.hidden = settings.enabled;
  state.textContent = s.popup.stateOff;

  for (const row of document.querySelectorAll<HTMLLIElement>("#types li")) {
    const type = row.dataset.type as PiiType;
    const { label, example } = s.types[type];
    (row.querySelector(".name") as HTMLElement).textContent = label;
    (row.querySelector(".hint") as HTMLElement).textContent = example;
    (row.querySelector("input") as HTMLInputElement).setAttribute("aria-label", s.popup.typeSwitch(label));
    // The tag shows the placeholder word the AI will see, in the chosen language.
    (row.querySelector(".tag") as HTMLElement).textContent = PLACEHOLDER_LABELS[language()][type];
  }

  const forget = $<HTMLButtonElement>("forget");
  if (!checked) {
    $("tab-status").textContent = s.popup.checking;
  } else if (!status) {
    $("tab-status").textContent = s.popup.unsupported;
    forget.disabled = true;
  } else {
    $("tab-status").textContent = s.popup.tabStatus(status.site, status.remembered, status.replaced);
    forget.disabled = status.remembered === 0;
  }
}

async function main(): Promise<void> {
  settings = await load();

  const enabled = $<HTMLInputElement>("enabled");
  const preview = $<HTMLInputElement>("preview");
  enabled.checked = settings.enabled;
  preview.checked = settings.preview;

  enabled.addEventListener("change", () => {
    settings = { ...settings, enabled: enabled.checked };
    render();
    void save();
  });
  preview.addEventListener("change", () => {
    settings = { ...settings, preview: preview.checked };
    void save();
  });
  for (const input of document.querySelectorAll<HTMLInputElement>('input[name="lang"]')) {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      settings = { ...settings, language: input.value as Language };
      render();
      void save();
    });
  }

  const template = $<HTMLTemplateElement>("type-row");
  const list = $("types");
  for (const type of PII_TYPES) {
    const row = template.content.firstElementChild?.cloneNode(true) as HTMLLIElement;
    row.dataset.type = type;
    const hint = row.querySelector(".hint") as HTMLElement;
    hint.id = `hint-${type}`;
    const input = row.querySelector("input") as HTMLInputElement;
    input.checked = settings.types[type];
    input.setAttribute("aria-describedby", hint.id);
    input.addEventListener("change", () => {
      settings = { ...settings, types: { ...settings.types, [type]: input.checked } };
      void save();
    });
    list.append(row);
  }
  render();

  status = await askTab({ kind: "waakhond:status" });
  checked = true;
  render();
  $("forget").addEventListener("click", () => {
    void askTab({ kind: "waakhond:forget" }).then((next) => {
      status = next;
      render();
    });
  });
}

void main();
