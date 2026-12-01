import { PII_TYPES } from "@waakhond/detector";
import { TYPE_LABELS } from "../shared/labels.ts";
import type { PopupMessage, StatusResponse } from "../shared/messages.ts";
import { parseSettings, SETTINGS_KEY } from "../shared/settings.ts";
import type { Settings } from "../shared/settings.ts";

/** The toolbar popup: switches (stored) and this tab's status (asked from the content script). */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function load(): Promise<Settings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return parseSettings(stored[SETTINGS_KEY]);
}

async function save(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

function renderState(settings: Settings): void {
  document.body.classList.toggle("disabled", !settings.enabled);
  // The status line only adds information when Waakhond is off; hiding it keeps the popup under 600px.
  $("state").hidden = settings.enabled;
  $("state").textContent = settings.enabled
    ? "Persoonsgegevens worden vervangen voordat je bericht wordt verstuurd."
    : "Waakhond staat uit. Berichten gaan ongewijzigd naar de AI.";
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

function renderTab(status: StatusResponse | undefined): void {
  const forget = $<HTMLButtonElement>("forget");
  if (!status) {
    $("tab-status").textContent = "Waakhond werkt op chatgpt.com en claude.ai. Open een van die sites in dit tabblad.";
    forget.disabled = true;
    return;
  }
  const values = status.remembered === 1 ? "1 waarde" : `${status.remembered} waarden`;
  $("tab-status").textContent = `${status.site}: ${values} in het geheugen, ${status.replaced} keer vervangen.`;
  forget.disabled = status.remembered === 0;
}

async function main(): Promise<void> {
  let settings = await load();

  const enabled = $<HTMLInputElement>("enabled");
  const preview = $<HTMLInputElement>("preview");
  enabled.checked = settings.enabled;
  preview.checked = settings.preview;
  renderState(settings);

  enabled.addEventListener("change", () => {
    settings = { ...settings, enabled: enabled.checked };
    renderState(settings);
    void save(settings);
  });
  preview.addEventListener("change", () => {
    settings = { ...settings, preview: preview.checked };
    void save(settings);
  });

  const template = $<HTMLTemplateElement>("type-row");
  const list = $("types");
  for (const type of PII_TYPES) {
    const row = template.content.firstElementChild?.cloneNode(true) as HTMLLIElement;
    const { label, example } = TYPE_LABELS[type];
    (row.querySelector(".name") as HTMLElement).textContent = label;
    const hint = row.querySelector(".hint") as HTMLElement;
    hint.textContent = example;
    hint.id = `hint-${type}`;
    (row.querySelector(".tag") as HTMLElement).textContent = type;
    const input = row.querySelector("input") as HTMLInputElement;
    input.checked = settings.types[type];
    input.setAttribute("aria-label", `${label} vervangen`);
    input.setAttribute("aria-describedby", hint.id);
    input.addEventListener("change", () => {
      settings = { ...settings, types: { ...settings.types, [type]: input.checked } };
      void save(settings);
    });
    list.append(row);
  }

  renderTab(await askTab({ kind: "waakhond:status" }));
  $("forget").addEventListener("click", () => {
    void askTab({ kind: "waakhond:forget" }).then(renderTab);
  });
}

void main();
