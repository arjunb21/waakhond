# Waakhond

**A Chrome extension that replaces Dutch personal data with placeholders before it reaches ChatGPT or Claude, and puts the real values back in the reply. Everything runs locally in your browser.**

*Nederlands: Waakhond vervangt BSN's, IBAN's, namen, adressen en andere persoonsgegevens door placeholders zoals `[PERSOON_1]` voordat je bericht naar ChatGPT of Claude gaat, en zet de echte waarden terug in het antwoord dat je ziet. Alles gebeurt lokaal in je browser.*

[![CI](https://github.com/arjunb21/waakhond/actions/workflows/ci.yml/badge.svg)](https://github.com/arjunb21/waakhond/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-black)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-ffd21f)

![Demo: a message with a name, BSN and IBAN is typed into ChatGPT; Waakhond shows the review panel; ChatGPT receives only placeholders; the reply shows the real values again](docs/images/demo.gif)

*Recorded on chatgpt.com on 1 December 2026. All data is synthetic.*

| Review before sending | Real values back in the reply (only on your screen) |
|---|---|
| ![The Waakhond review panel lists seven fields found in a message, each with a checkbox, the original value and its placeholder, plus a preview of the message as it will be sent](docs/images/review-panel.png) | ![A chat reply in which the names, BSN and address show the real values again, marked with a dotted underline](docs/images/restored-reply.png) |

All data in these images is synthetic.

## Why

People paste client notes, emails and case files into AI chatbots every day. In the Netherlands those texts are full of BSNs, IBANs, names and addresses: personal data under the AVG/GDPR that then sits on someone else's servers. Waakhond lets you keep using the AI while the personal data stays on your machine:

```text
You type     Write to Mrs Sanne de Vries that her BSN 111222333 is on file.
AI receives  Write to Mrs [PERSON_1] that her BSN [BSN_1] is on file.
AI replies   Dear Mrs [PERSON_1], we have recorded BSN [BSN_1].
You see      Dear Mrs Sanne de Vries, we have recorded BSN 111222333.
```

## How it works

1. **Detect.** A Dutch-specific detector (`packages/detector`) finds eight kinds of personal data. Numbers are checked with their real checksums: the **elfproef** for BSNs and **mod-97** for IBANs, so order numbers and typos are not flagged. Names are found from name lists plus context clues ("mevrouw", "Beste …,", initials, form fields), with care for surnames that are also words (Bakker, Visser, de Boer).
2. **Review.** When you press Enter or click send on chatgpt.com or claude.ai, Waakhond pauses the send and shows what it will replace. Untick a field to keep it, press **Enter** to replace and send, **Origineel versturen** to send this one message unchanged, or **Esc** to go back.
3. **Replace, verify, send.** It writes the safe text into the site's editor, reads it back, and only sends if the editor really holds the safe text. If not, nothing is sent.
4. **Restore.** Placeholders in the reply are shown as the real values again, with a dotted underline. They are drawn in a closed shadow root, so the chat site's own scripts cannot read them.

The plain-language tour of every part is in [EXPLAINED.md](EXPLAINED.md). The reasoning behind each choice is in [DECISIONS.md](DECISIONS.md).

## What it detects

| Type | Placeholder | Example (synthetic) | How |
|---|---|---|---|
| Names | `[PERSON_n]` / `[PERSOON_n]` | Sanne de Vries, J.P. de Vries, mevrouw Visser | name lists + context clues |
| BSN | `[BSN_n]` | 111 222 333 | 9 digits + elfproef |
| IBAN | `[IBAN_n]` | NL91 ABNA 0417 1643 00 | shape + mod-97, all SEPA countries |
| E-mail | `[EMAIL_n]` | sanne@example.nl | pattern |
| Phone | `[PHONE_n]` / `[TELEFOON_n]` | 06-12345678, +31 6 …, 020-… | Dutch numbering plan |
| Postcode | `[POSTCODE_n]` | 1234 AB | 4 digits + 2 letters, never SA/SD/SS |
| Street + number | `[ADDRESS_n]` / `[ADRES_n]` | Kerkstraat 12, Laan van Meerdervoort 120-B | street suffixes + context |
| Date of birth | `[DATE_OF_BIRTH_n]` / `[GEBOORTEDATUM_n]` | geboren op 12-03-1987 | date + birth keyword |

Every type can be switched off in the popup.

## English and Dutch

The interface is available in **English** and **Dutch**. By default it follows your browser's language; the **EN | NL** switch in the popup changes it. The placeholders follow the language too: `[PERSON_1]`, `[PHONE_1]`, `[ADDRESS_1]` and `[DATE_OF_BIRTH_1]` in English, `[PERSOON_1]`, `[TELEFOON_1]`, `[ADRES_1]` and `[GEBOORTEDATUM_1]` in Dutch.

## Results

Measured on 600 synthetic Dutch texts (emails, client notes, chats, invoices, forms) with 1,305 labelled items. Full tables and method: [`eval/RESULTS.md`](eval/RESULTS.md).

The **held-out** texts were written by a separate process that never saw the detector, and were never inspected or tuned on. That is the honest number:

| Type | Precision | Recall | Labelled |
|---|---:|---:|---:|
| Names (PERSOON) | 95.8% | 92.9% | 98 |
| BSN | 100% | 100% | 11 |
| IBAN | 100% | 100% | 15 |
| E-mail | 100% | 100% | 13 |
| Phone | 100% | 92.3% | 26 |
| Postcode | 100% | 91.7% | 12 |
| Street + number | 94.7% | 94.7% | 19 |
| Date of birth | 100% | 91.7% | 12 |
| **All types** | **97.5%** | **94.2%** | 206 |

On all 600 texts, every structured type (BSN, IBAN, e-mail, phone, postcode) is at 98.5% or higher for both precision and recall. CI fails if any of them drops below 95%. Names improved from 86.0% precision and 81.6% recall at baseline (held-out) through error analysis on the other two splits. The detector takes about 0.5 ms per text.

## Install

Waakhond is not in the Chrome Web Store yet. You can install it in two ways.

### From the release (no build needed)

1. Download `waakhond-1.0.1.zip` from the [latest release](https://github.com/arjunb21/waakhond/releases/latest) and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder (the one that contains `manifest.json`).
4. Open chatgpt.com or claude.ai and send a message with (synthetic) personal data.

### From source

```bash
git clone https://github.com/arjunb21/waakhond.git
```

```bash
cd waakhond && npm ci && npm run build
```

Then in Chrome:

1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and choose `packages/extension/dist`.
3. Open chatgpt.com or claude.ai and send a message with (synthetic) personal data.

Requires Node 22 or newer and Chrome 120 or newer.

## Development

| Command | What it does |
|---|---|
| `npm test` | Unit tests (Vitest): detector, pseudonymiser, extension logic in jsdom |
| `npm run test:e2e` | End-to-end tests (Playwright): the real extension in Chromium against ProseMirror mock pages of both sites |
| `npm run eval` | Grades the detector on the test set and writes `eval/RESULTS.md` |
| `npm run lint` / `npm run typecheck` | ESLint (also bans network APIs in source) and TypeScript |
| `npm run testset:generate` | Regenerates the dev split and converts the independent splits |

```text
packages/detector/    the detector: zero dependencies, runs in browsers and Node
packages/extension/   the Chrome extension (adapters per site, send guard, review panel, restorer, popup)
testset/              600 labelled synthetic texts in three splits, and the generator
eval/                 the grading script and RESULTS.md
```

The detector is a standalone package, so it can be reused elsewhere, for example server-side in an AI gateway:

```ts
import { Pseudonymizer } from "@waakhond/detector";

const p = new Pseudonymizer();
p.pseudonymize("Beste Sanne, je BSN is 111222333.").text; // "Beste [PERSOON_1], je BSN is [BSN_1]."
p.restore("Dank je, [PERSOON_1]!"); // "Dank je, Sanne!"
```

## Privacy

- **100% local.** No servers, no accounts, no analytics. The extension makes no network requests: the source code is linted against network APIs, the popup's Content Security Policy blocks connections (`connect-src 'none'`), and the end-to-end tests record every request and fail on any.
- **One permission:** `storage`, for your switches. Content scripts run only on `chatgpt.com`, `chat.openai.com` and `claude.ai`.
- **Nothing personal on disk.** Which placeholder stands for which value is kept only in the memory of that browser tab and disappears when you close or reload it. The popup has **Vergeet alles in dit tabblad** to clear it immediately.
- **Real values are never written back into the chat site's page.** They are shown in closed shadow roots, out of reach of the site's own scripts.

Full privacy policy: [PRIVACY.md](PRIVACY.md) (also as a web page in [`docs/privacy.html`](docs/privacy.html)).

## Tested on the live sites

On 1 December 2026, in a normal Chrome profile with the extension loaded: chatgpt.com (logged out) and claude.ai (logged in). Both send paths (Enter and the send button) were intercepted, the AI received only placeholders, replies showed the real values again, and the page's own HTML contained none of the real values. The extension made no network requests. ChatGPT had changed its page structure since the adapter was first written; updating the selectors took one small change in `packages/extension/src/adapters/chatgpt.ts`.

## Known limitations

- **Names without any clue are missed**, especially lowercase first names in chat ("katarzyna ben je er?") and names not in the lists. On the held-out set, 7% of names were missed and 4% of name replacements were wrong.
- **A phone number can be missed** when a space and another digit follow it ("06 12345678 1234 AB").
- **An invisible character right before a value**, together with another one inside it, can still hide that value.
- **Capitalised @-mentions are treated as people**, so `@Coolblue` is replaced too. That is the safe direction.
- **Only typed text is checked.** Files, images, voice input and pasted screenshots are not. Typed text is checked in the main message box and in other editors on the page, such as the box for editing an earlier message.
- **After reloading a tab**, older replies show placeholders instead of real values, because the mapping is deliberately not stored. New placeholders skip numbers that are still visible, so an old reply never shows someone else's data.
- **The sites' copy buttons** copy the AI's original text, with placeholders.
- **The AI only sees labels.** For some tasks it needs the real value (checking whether a BSN is valid, for example); use **Origineel versturen** for that message if you are allowed to.
- **ChatGPT was tested logged out.** Its logged-in interface may use a different editor; the adapter covers both known variants, and any other editor on the page is checked as well.
- **Site changes can break the integration.** The site-specific code is in two small adapter files (`packages/extension/src/adapters/`). If a site renames its editor or send button, Waakhond stops intercepting until those are updated; it never sends something it could not check.
- **Not legal advice.** Waakhond reduces what you share; it does not make an AI provider fit for every kind of personal data.
- **All test data is synthetic.** Real-world text may be messier than the 600 test texts.

## License

[MIT](LICENSE). The bundled font Hanken Grotesk is licensed under the SIL Open Font License 1.1 (`packages/extension/static/fonts/OFL-hanken-grotesk.txt`).
