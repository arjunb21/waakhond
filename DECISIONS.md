# Decisions

Each entry: what was decided, what else was considered, and why. Written so it can be explained in an interview.

---

## D1. A rule-based detector with checksums, not a machine-learning model

**Decided:** detect personal data with hand-written recognizers: regular expressions plus checksums (elfproef for BSN, mod-97 for IBAN), name lists plus context clues for names.

**Alternatives:** a named-entity model (spaCy `nl_core_news`, a BERT-style model via transformers.js / ONNX), or a hosted PII API.

**Why:**
- The hard requirement is "100% local, no network". A hosted API is out. A local model means a 40–400 MB download inside a browser extension, slow start-up and battery cost on every keystroke-sized check.
- Structured Dutch identifiers have **checksums**. A random 9-digit number passes the elfproef about 1 time in 11; a random IBAN-shaped string passes mod-97 about 1 time in 97. That gives near-perfect precision for free, which no statistical model beats.
- Rules are explainable: when something is or is not replaced, you can point at the exact rule. That matters for a privacy tool.
- Measured cost: names, the one type where a model would help most, reach 95.8% precision / 92.9% recall on the held-out set. The README is honest about that gap.
- The detector runs at about 0.5 ms per text, so it can run on every send without anyone noticing.

## D2. The detector is a separate package with zero dependencies

**Decided:** `packages/detector` is a standalone TypeScript library (browser and Node) with no runtime dependencies; the extension imports it like any other package.

**Alternatives:** keep the detector inside the extension; publish nothing.

**Why:** it will be reused in a second project (Poortwachter, an AI gateway) that runs server-side. Keeping it free of DOM and Chrome APIs makes that a plain import. Zero dependencies keeps the supply-chain surface of a privacy tool minimal.

## D3. Three evaluation splits, two of them written by a separate process

**Decided:** 600 synthetic texts in three splits:
- **dev** (400): generated from templates by `testset/generate.ts`, used for error analysis;
- **validation** (100): written by a separate agent that never saw the detector; used to choose between rule variants;
- **held-out** (100): written the same way; never inspected, only reported.

**Alternatives:** one generated set of 500 texts; one set split randomly.

**Why:** if the same person writes the templates and the rules, the score mostly measures how well they guessed their own templates. Independent text gives an honest number. This paid off twice:
1. Names on held-out went from 86.0/81.6 (precision/recall) at baseline to 95.8/92.9. The gain is real, because the held-out set was never used for tuning.
2. The validation split **disproved one of my rules**: I assumed lowercase `@handles` are people and capitalised ones are brands. In realistic chat text it is the reverse (`@hr`, `@sales` vs `@Rishi`), so the rule was flipped.

Honest caveats, also in `eval/RESULTS.md`: validation errors were inspected and some common first names I saw there were added to a systematically expanded name list, so the validation score is optimistic. Only the held-out score is unbiased.

## D4. Strict and overlap metrics, plus a character-level "leak rate"

**Decided:** report precision/recall with exact span matching (strict) and with "right type, overlapping" (lenient), plus the share of personal-data characters left unmasked by *any* detection.

**Why:** for an NLP benchmark, exact spans matter. For privacy, what matters is whether the sensitive characters were covered. Reporting both avoids hiding behind whichever looks better.

## D5. Placeholders look like `[PERSOON_1]`, numbered per value, per tab

**Decided:** Dutch type names in brackets with a counter. The same value always gets the same placeholder within a tab (also across messages), and different spellings of the same number (`NL91ABNA…` vs `NL91 ABNA …`) share one.

**Alternatives:** random tokens (`a8f3`), fake but realistic values ("Jan Jansen"), hashing.

**Why:** the AI must still understand the text: "[PERSOON_1] emailed [PERSOON_2]" keeps the structure, a random token does not say it is a person. Fake values are dangerous: the AI might treat them as real and the user might not notice which values are fake. Consistent numbering lets the AI keep people apart over a whole conversation. Restoring also accepts the markdown-escaped form `\[PERSOON\_1\]` and a bare `PERSOON_1`, because chat UIs sometimes render brackets away.

## D6. Overlaps are resolved by type priority, then length

**Decided:** EMAIL > IBAN > BSN > TELEFOON > GEBOORTEDATUM = POSTCODE > ADRES > PERSOON.

**Why:** the more specific (and checksummed) a pattern, the more it should win. An email address that contains a name is an email; an IBAN's digits must never become a BSN; a street named after a person (`Pieter de Hoochweg 55b`) is an address.

## D7. Surnames that are also words need a clue

**Decided:** words like Bakker, Visser, Smit, de Boer, Kok are only names when something points at a person: a title (`mevrouw Visser`), a first name (`Jan Bakker`), initials, a capital letter mid-sentence not after an article, or an earlier unambiguous mention in the same text ("name memory").

**Why:** "ik ga naar de bakker" must not lose its baker, while "meneer Bakker" must lose his name. Name memory catches "Pieter Bakker komt morgen. Bakker neemt…" without flagging every baker.

## D8. Business references switch off number recognizers

**Decided:** a valid-looking BSN or phone number right after "ordernummer", "klantnummer", "factuur", "kenmerk" and similar is not flagged.

**Why:** these are business identifiers, not personal data, and they are the most common source of false positives in invoices and order confirmations.

## D9. Minimal Manifest V3 permissions: only `storage`

**Decided:** permissions `["storage"]`; static `content_scripts` matching `https://chatgpt.com/*`, `https://chat.openai.com/*`, `https://claude.ai/*`; no `host_permissions`, no background service worker, no `tabs`, no `scripting`, no `webRequest`. Extension pages have a CSP with `connect-src 'none'`.

**Alternatives:** `activeTab` + programmatic injection; `<all_urls>` to support more chatbots.

**Why:** the Chrome docs (checked 2026-12-01) say statically declared content scripts do not need `host_permissions`, and `storage` shows no install warning. Every extra permission is something a reviewer, or an attacker who compromises the extension, could use. `connect-src 'none'` makes "no network requests" an enforced property of the popup, not just a promise. A content script uses the page's CSP, so for it the guarantee comes from code (an ESLint rule bans `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` and `sendBeacon`), from the end-to-end test, which records every request, and from code review.

## D10. The placeholder mapping lives only in the content script's memory

**Decided:** one `Pseudonymizer` object per tab, in memory. Reloading the tab forgets everything; the popup has "Vergeet alles in dit tabblad".

**Alternatives:** `chrome.storage.session` (survives reloads), `chrome.storage.local`.

**Why:** the requirement says no personal data on disk, and memory-only is the smallest attack surface. Cost: after a reload, older replies show placeholders again. That is documented as a limitation and it fails safe.

## D11. Intercept sending in the capture phase, rewrite via a synthetic paste, verify, and fail closed

**Decided:** listen for Enter, send-button clicks and form submits on `window` in the capture phase, so we run before the site's handlers. If personal data is found, stop the event, show the review, write the new text into the editor with a synthetic `paste` event, wait two frames, **read the editor back and compare**, and only then click send ourselves.

**Alternatives:** patch `fetch` / `XMLHttpRequest` in the page to rewrite the request body; set `innerHTML` of the editor.

**Why:**
- Rewriting network requests needs code in the page's main world, a different body parser per site, and it breaks silently when the site changes its API. It also cannot show the user a preview of what they typed.
- Both sites use ProseMirror, which keeps its own document model; writing the DOM directly is undone on the next keystroke. A paste is what ProseMirror is built to accept.
- The read-back check is the safety net: if the site's editor did not accept the change, Waakhond **does not send**. "Better a blocked message than a leaked one."
- Reading the editor walks every text node and fails closed if any character is unaccounted for, so text cannot hide from the detector in an unexpected element (found in the security review).

## D12. Real values are shown in closed shadow roots, never written into the page

**Decided:** the restorer keeps the placeholder out of the site's text node and inserts its own `<span data-waakhond-value>` whose **closed** shadow root renders the real value. It never removes a node the site owns.

**Alternatives:** replace the placeholder text in the page's text nodes (the first version).

**Why:** found by the automated security review. Anything in the page's DOM can be read by the site's own scripts, including session-replay analytics that upload DOM snapshots. That would quietly undo the whole point. Closed shadow roots are rendered and read by screen readers (the end-to-end test checks Chrome's accessibility tree), but page scripts get `null` for `shadowRoot`. Never removing site-owned nodes avoids the classic "React crashes on removeChild" problem that translation extensions cause.

## D13. UI in a shadow root, Dutch modernist form design

**Decided:** the review panel lives in its own shadow root; its visual language is a Dutch modernist form (Total Design / Studio Dumbar era): signal-yellow form band, hairline rules, every replaced value shown as a numbered form field. Standard controls (checkboxes, buttons, switches). Theme follows the host page's actual background, not the OS setting.

**Alternatives:** a floating rounded card with a shield icon and a green "Protected" badge (the category default).

**Why:** the shadow root stops the site's CSS breaking the panel and stops ours leaking into the site. The design was chosen with the Impeccable design process, which assigns a direction from a ranked list rather than taking the first idea. The "numbered field" metaphor is the product's mechanism: `[PERSOON_1]` literally is field PERSOON 1. Theme detection reads the host page, because ChatGPT and Claude have their own theme switches that can disagree with the OS.

## D14. End-to-end tests run the real extension against local mock pages

**Decided:** Playwright launches Chromium with the unpacked dev build and drives local mock pages of chatgpt.com and claude.ai built on real ProseMirror. The tests check what the "AI" received, that no real value is in the page DOM, that zero requests leave the machine, and that the console is clean.

**Alternatives:** test only on the live sites; unit tests only.

**Why:** the live sites need a login and change often; a mock with the same editor and the same DOM hooks gives a fast, repeatable test that also runs in CI. The live sites are tested by hand at the end (see PROGRESS.md). The dev build adds `localhost` to the content-script matches; the production build does not.

## D15. Tooling choices

- **npm workspaces** rather than pnpm or Turborepo: two packages do not need a build orchestrator, and npm ships with Node.
- **TypeScript 6.0, not 7.0.** TypeScript 7 (the Go rewrite) is out, but `typescript-eslint` only supports `<6.1`. Upgrade when it does.
- **esbuild** to bundle the extension: one file per entry point and no remote code, which Manifest V3 requires anyway.
- **Vitest + jsdom** for unit tests; tests import TypeScript sources through a `source` export condition, so no build step is needed before testing.
- **ESLint `no-restricted-globals`** bans network APIs in source code: "no network requests" is checked by the linter as well as by tests.

## D16. Repository housekeeping on the author's Mac

**Decided:** `node_modules` and the git database live in `*.nosync` folders (`scripts/hide-node-modules-from-icloud.sh`).

**Why:** the project sits in an iCloud-synced Documents folder on a full iCloud account; iCloud skips anything ending in `.nosync`. This has no effect for anyone cloning the repository.

## D17. Placeholders from an earlier session are never reused

**Decided:** before issuing a new placeholder number, the content script checks whether that placeholder is already visible on the page (outside editors) and skips the number if so (`Pseudonymizer` option `isReserved`).

**Alternatives:** random suffixes per session (`[PERSOON_1_k3f]`); storing the mapping across reloads.

**Why:** found in the final code review. Numbering restarts after a reload or "Vergeet alles", while older replies still show `[PERSOON_1]` from before. Reusing the number made the old reply display the *new* person's real data, and the AI saw one label for two people. Skipping visible numbers keeps placeholders short and readable, keeps the mapping memory-only (D10), and old replies safely keep showing their placeholder.

## D18. Every place you can send from is checked, not only the main composer

**Decided:** besides the adapter's composer and send button, the send guard also checks Enter in any other editor on the site and clicks on submit-like buttons ("Send", "Verzenden", "Opslaan", `type=submit`) next to an editor, and then re-triggers exactly the control the user used.

**Why:** the security review pointed out that editing an earlier message uses a second editor with its own button; text sent from there would have bypassed Waakhond. Checking more places is cheap: a message without personal data passes straight through.

**How it decides:** one decision covers every editor a send action could include (for a send button: the main composer and the editor next to the button). No personal data anywhere: the site sends. Personal data in exactly one editor: that one is reviewed and the same button is clicked again. Personal data in more than one, or an editor that cannot be read: nothing is sent and the user is told. Three rounds of the automated security review on 2026-12-01 shaped this; an earlier version that checked the editors one after another could re-send an unchecked one.

## D19. Reviews are independent and every finding is validated before it is fixed

**Decided:** design, security and code reviews were done by separate agents that did not share the builder's context, and each reported issue was re-checked by another independent agent before fixing. Every confirmed issue got a failing test first.

**Why:** an author reviewing their own work mostly confirms their own assumptions. The final code review found three real bugs this way (a missed phone format, placeholder reuse after reload, a restorer edge case) that 205 passing tests had not caught.

## D21. English and Dutch, including the placeholders

**Decided:** the whole interface (review panel, notices, restore tooltips, popup) is available in English and Dutch. The language setting is "auto" (Dutch for a Dutch browser, English otherwise) or a fixed choice via the EN | NL switch in the popup. The placeholders follow the language too: `[PERSON_1]`, `[PHONE_1]`, `[ADDRESS_1]`, `[DATE_OF_BIRTH_1]` in English, `[PERSOON_1]` and so on in Dutch.

**Alternatives:** Chrome's built-in `chrome.i18n`; translating only the interface and keeping Dutch placeholders.

**Why:**
- `chrome.i18n` always follows Chrome's own language and the user cannot switch it, so it is used only for the extension's name and description (`_locales/`). The interface uses its own small dictionary (`packages/extension/src/shared/i18n.ts`), and a test checks that both languages have exactly the same keys.
- The AI reads the placeholders. In an English conversation `[PERSON_1]` is clearer than `[PERSOON_1]`.
- The detector stays Dutch by default (`PLACEHOLDER_LABELS.nl`), so Poortwachter and other users are unaffected. Switching language mid-conversation keeps existing placeholders, and restoring recognises labels in both languages.

## D20. The repository stayed private until the final reviews were done

**Decided:** created as a private GitHub repository for CI, made public only after the final security and code reviews.

**Why:** nothing unreviewed gets published, and the portfolio's first public commit is the finished state.

## D22. The detector also reads the text with look-alike characters made plain

**Decided:** besides the text itself, the recognizers run on plain readings of it (`packages/detector/src/plain.ts`): special spaces become spaces, typographic dashes become `-`, full-width digits become digits, invisible characters disappear or become a space. Everything found is translated back to its exact place in the original. Ordinary text has only one reading, so nothing changes there.

**Alternatives:** rewrite the message itself before checking it, as Poortwachter does; add the special characters to every pattern.

**Why:**
- Text copied from Word, PDFs and web pages often has a no-break space inside a number. Up to v1.0.0 such a BSN, IBAN, phone number or postcode was not found, and the message was sent without a review. Writing the dev and validation texts with no-break spaces made the detector miss 515 values; it now misses none of them.
- Rewriting the message would change text the user did not ask to change, and it would break the positions the review panel and the swap rely on.
- Changing every pattern is easy to forget in the next one. One step in front covers all of them.
- A dash or an invisible character can sit inside a value or between two values. Choosing one meaning loses the other case, so each is its own reading.
- The original is read first, and a later reading may only add to what is found: it can widen an earlier find, but never uncover part of one. If it crosses an earlier find, only the part that is still uncovered is added.

**What the review changed:** the first version put the finds of all readings in one pool and let D6 choose. The independent review showed that this lost data v1.0.0 did hide. In `NL91 ABNA 0417 1643 00–jan@example.nl` the plain dash glued `00` to the e-mail address, the e-mail address won, and most of the IBAN was sent. The tests now join every pair of types with a dash, a zero-width space and a no-break space, and check that nothing of either value is left.

**Known gap:** an invisible character right before a value together with another one inside it can still hide that value, because one reading treats all invisible characters the same. A reading that treats them differently was tried and left out: it found more than half of these, but also flagged a few ordinary words.

**Cost:** text with special characters is read up to five times. A 1,000-character message takes about a millisecond, one of 100,000 characters just under a second.
