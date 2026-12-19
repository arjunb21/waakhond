# Waakhond progress

Read this first when resuming. Tick items as they are done; the next unticked item is where to continue.

Repo notes for whoever resumes:
- The repo lives in an iCloud-synced folder. `node_modules` and the git database live in `*.nosync` folders.
  After every `npm install`, run `./scripts/hide-node-modules-from-icloud.sh`.
- TypeScript is pinned to 6.0.x (typescript-eslint does not support TS 7 yet). See DECISIONS.md.

## Phase 0: setup
- [x] Monorepo with npm workspaces (`packages/detector`, `packages/extension`)
- [x] TypeScript, ESLint (flat config, bans network APIs), Vitest configs
- [x] Labelling guide `testset/LABELING.md`
- [x] GitHub Actions CI (lint, typecheck, test, eval)
- [x] MIT licence, initial commit

## Phase 1: test set + detector + evaluation
- [x] Held-out set written independently (`testset/heldout-raw.jsonl` -> `testset/heldout.jsonl`)
- [x] Generator for ~400 dev texts (`testset/generate.ts` -> `testset/dev.jsonl`)
- [x] Detector, test-first: checksums (elfproef, mod-97)
- [x] Detector: BSN, IBAN, email, phone
- [x] Detector: postcode, address, date of birth
- [x] Detector: person names (lists + context)
- [x] Detector: overlap resolution, per-type toggles, pseudonymiser + restore
- [x] Eval script -> `eval/RESULTS.md` (precision/recall per type, dev + held-out)
- [x] Improve weakest types until plateau / structured types >= 95%
- [x] Phase 1/2 security review: automatic security-guidance hook on every commit; 2 findings fixed (restorer DOM leak, composer read)

## Phase 2: extension
- [x] Manifest V3, minimal permissions, esbuild build
- [x] Site adapters: chatgpt.com, claude.ai
- [x] Intercept send, replace, preview with undo-for-this-message
- [x] Restore real values in displayed replies
- [x] Popup: on/off + per-type toggles
- [x] Unit tests for the extension logic (jsdom)
- [x] Test in Chrome on local ProseMirror mock pages (Playwright, real Chromium + unpacked extension): console clean, zero network requests. DevTools MCP's extension tools are off by default (needs `--categoryExtensions`): left for the user.
- [x] Impeccable finish review: 7 of 8 fixes verified, follow-ups applied

## Notes
- Validation split (100 texts, independent) added in Phase 1; see DECISIONS.md D3.
- Repo is private on GitHub until the final reviews are done (DECISIONS.md D17).

## Phase 3: polish
- [x] README (what/why/install/results table/limitations/GIF placeholder/privacy)
- [x] Privacy policy page (`docs/privacy.html` + `PRIVACY.md`)
- [x] CI runs tests + eval
- [x] Final security review (no findings at the >= 8/10 bar) + code review (3 issues, all validated and fixed with regression tests); coverage gap for other editors closed
- [x] DECISIONS.md, EXPLAINED.md, X-POSTS.md complete
- [x] DESIGN.md (Impeccable documenter)
- [ ] Make the repository public

## Live test log (2026-12-01)
- chatgpt.com (logged out) has a new interface: textarea `#mobile-composer-prompt` + submit button "Send message". Adapter updated (test-first).
- claude.ai matches the adapter: ProseMirror `data-testid="chat-input"` + `chat-input-send`.
- One synthetic test message was sent to ChatGPT before the extension was loaded (no real data).
- With the extension loaded (user's own Chrome, via Claude in Chrome):
  - chatgpt.com (logged out): Enter and the send button are both intercepted; the panel finds all fields; ChatGPT receives placeholders; the reply (also in a "Writing" canvas block) shows real values; a repeated name keeps its placeholder (PERSOON_2). 0 of 5 real values in the page HTML; restore hosts' shadowRoot is null to page JS; all 26 tab requests go to chatgpt.com, none from the extension.
  - claude.ai (logged in): multi-line message with name, date of birth, IBAN and e-mail; all four replaced; reply restored. 0 of 4 real values in the page HTML; 0 requests to chrome-extension://; no console errors.
  - Found and fixed: the panel was clipped at the top when the composer sits mid-screen (ChatGPT logged out); it now goes below the composer when there is more room there, and its height always fits.
- Process slip: commit `06f6959` was pushed with failing tests (a grep on the test summary was used as the gate). Fixed in the next commit; gates now use exit codes.

## After launch
- [x] English and Dutch interface + language switch (EN | NL) and language-specific placeholders (DECISIONS.md D21)
- [x] Demo re-recorded in English on chatgpt.com (docs/images/demo.gif; MP4 for X in the user's Downloads)
- [x] GitHub release v1.0.0 with the ready-made ZIP (load unpacked, no build needed); README install section updated

## Fix: special characters (2026-12-12)
- [x] Numbers with no-break spaces, typographic dashes, full-width digits or invisible characters were not found (in v1.0.0). Fixed in the detector, test-first (DECISIONS.md D22)
- [x] Tests: the dev and validation texts rewritten with special characters, and a paste from Word in real Chromium
- [x] Independent review: 1 serious problem (two values joined by a special character: part of the first was sent) and 3 smaller ones, all fixed test-first. 360,000 random texts compared with v1.0.0: nothing it hid is uncovered now
- [x] Release v1.0.1 on GitHub with the new ZIP (2026-12-19); README install section updated
- [ ] Separate issue, older than this fix: in ordinary text a phone number is missed when a space and a digit follow it ("06 12345678 1234 AB"), and a date of birth right before a postcode is partly read as a phone number

## Needs the user
- [x] Live tests on chatgpt.com (logged out; the user is not logged in to ChatGPT in Chrome) and claude.ai (logged in), 2026-12-01
- [x] Demo GIF
- [ ] Chrome Web Store publishing (listing, ZIP and images ready in docs/store/; waiting for the user's developer registration)
