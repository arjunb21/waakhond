# Product

<!-- impeccable:product-schema 1 -->

> Written without an interview: the owner asked for autonomous work. Facts below come from the owner's
> written brief; anything marked *(assumption)* was inferred and should be confirmed.

## Platform

web

## Stack
Chrome extension, Manifest V3. Plain TypeScript, HTML and CSS bundled with esbuild; no UI framework.
No remote fonts, scripts or assets (extension CSP `script-src 'self'`). The in-page panel renders inside
a shadow root so the host site's CSS cannot reach it.

## Users
Dutch-speaking professionals who paste work text into ChatGPT or Claude: client notes, emails, case
files, invoices *(assumption: zorg, HR, juridisch, gemeente, administratie are the main settings)*.
They are mid-task, want the AI's help, and must not leak a client's BSN, IBAN or name while getting it.
A secondary audience is the reviewer of this open-source portfolio project (Dutch AI companies).

## Product Purpose
Waakhond sits between the user and the chatbot. Before a message is sent it finds Dutch personal data,
swaps it for placeholders such as `[PERSOON_1]` or `[BSN_1]`, and when the reply comes back it shows the
real values again. The AI provider never receives the real data. Success: the user keeps working at full
speed and nothing personal leaves the browser.

## Positioning
Everything happens locally in the browser: no servers, no accounts, no analytics, no network requests.
The detector is Dutch-specific (elfproef for BSN, mod-97 for IBAN, Dutch name lists and context clues)
and its accuracy is measured publicly on a labelled synthetic test set.

## Operating Context
- The review panel appears on top of chatgpt.com and claude.ai, right after the user presses Enter or
  the send button, in either site's light or dark theme.
- The popup opens from the Chrome toolbar; it is visited occasionally to switch types on or off.
- Placeholder-to-value mappings live only in memory for the current tab and vanish on reload.

## Capabilities and Constraints
- Types: Namen (PERSOON), BSN, IBAN, E-mail, Telefoon, Postcode, Straat + huisnummer (ADRES), Geboortedatum.
- Each type can be switched off; a master switch turns everything off; the review step can be skipped.
- Per message, the user can untick single items, send the original instead ("ongedaan maken voor dit
  bericht"), or go back and edit.
- The only stored data are these switches (chrome.storage.local). Never personal data.
- UI language: Dutch.

## Brand Commitments
- Name: Waakhond ("watchdog"). Placeholder labels are Dutch upper-case type names in brackets.
- Voice: plain, calm, precise Dutch; says what happened and what the user can do. No hype, no fear.
- Must not imitate any real organisation's branding (no Rijksoverheid, Belastingdienst or bank look-alikes).

## Evidence on Hand
- Accuracy numbers: `eval/RESULTS.md` in the repository. Never quote other numbers.
- All example data shown in the UI is synthetic and must stay synthetic.

## Product Principles
1. Nothing personal leaves the browser; when in doubt, block rather than send.
2. Never surprise the user: show what will change before it changes, and make undo one click.
3. Stay out of the way: one decision per message, keyboard-first, gone the moment it is answered.
4. Be honest about limits: name detection is imperfect, and the UI never claims otherwise.

## Accessibility & Inclusion
WCAG 2.2 AA: full keyboard operation of the panel (Enter confirms, Esc goes back), visible focus,
4.5:1 text contrast in both themes, respects `prefers-reduced-motion`, labels on every control.
