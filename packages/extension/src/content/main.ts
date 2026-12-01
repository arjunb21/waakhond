import { Pseudonymizer } from "@waakhond/detector";
import { adapterFor, ADAPTERS } from "../adapters/index.ts";
import type { SiteAdapter } from "../adapters/index.ts";
import { isPopupMessage } from "../shared/messages.ts";
import type { StatusResponse } from "../shared/messages.ts";
import { DEFAULT_SETTINGS, parseSettings, SETTINGS_KEY } from "../shared/settings.ts";
import type { Settings } from "../shared/settings.ts";
import { placeholderOnPage } from "./reserved.ts";
import { ReplyRestorer } from "./restorer.ts";
import { ReviewPanel } from "./review-panel.ts";
import { SendGuard } from "./send-guard.ts";

/** Set by the build: true only in the development build used for local end-to-end tests. */
declare const __DEV__: boolean;

/**
 * Content script entry. Runs on chatgpt.com and claude.ai only (see manifest).
 * The placeholder mapping lives in this script's memory: one Pseudonymizer per
 * tab, gone when the tab reloads or closes. Nothing personal is ever stored.
 */
function resolveAdapter(): SiteAdapter | undefined {
  const exact = adapterFor(location.hostname);
  if (exact) return exact;
  // The dev build also matches localhost, where mock pages say which site they imitate.
  if (__DEV__ && (location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    const id = document.documentElement.dataset.waakhondMock;
    return ADAPTERS.find((a) => a.id === id);
  }
  return undefined;
}

function start(adapter: SiteAdapter): void {
  let settings: Settings = DEFAULT_SETTINGS;
  chrome.storage.local
    .get(SETTINGS_KEY)
    .then((stored) => {
      settings = parseSettings(stored[SETTINGS_KEY]);
    })
    .catch(() => {
      // Keep the safe defaults (everything on).
    });
  chrome.storage.onChanged.addListener((changes, area) => {
    const change = changes[SETTINGS_KEY];
    if (area === "local" && change) settings = parseSettings(change.newValue);
  });

  // Never reuse a placeholder number that an earlier session left visible on the page.
  const pseudonymizer = new Pseudonymizer({ isReserved: (p) => placeholderOnPage(document, p) });
  const panel = new ReviewPanel(document, () => adapter.findComposer(document));
  const guard = new SendGuard({ doc: document, win: window, adapter, pseudonymizer, ui: panel, getSettings: () => settings });
  const restorer = new ReplyRestorer(document.body, pseudonymizer);
  guard.attach();
  restorer.start();

  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id || !isPopupMessage(message)) return false;
    if (message.kind === "waakhond:forget") {
      restorer.removeAll();
      pseudonymizer.clear();
    }
    const status: StatusResponse = { site: adapter.name, remembered: pseudonymizer.size, replaced: guard.replacedCount };
    sendResponse(status);
    return false;
  });
}

const adapter = resolveAdapter();
if (adapter) start(adapter);
