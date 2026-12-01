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
- [ ] GitHub Actions CI (lint, typecheck, test, eval)
- [ ] MIT licence, initial commit

## Phase 1: test set + detector + evaluation
- [ ] Held-out set written independently (`testset/heldout-raw.jsonl` -> `testset/heldout.jsonl`)
- [ ] Generator for ~400 dev texts (`testset/generate.ts` -> `testset/dev.jsonl`)
- [ ] Detector, test-first: checksums (elfproef, mod-97)
- [ ] Detector: BSN, IBAN, email, phone
- [ ] Detector: postcode, address, date of birth
- [ ] Detector: person names (lists + context)
- [ ] Detector: overlap resolution, per-type toggles, pseudonymiser + restore
- [ ] Eval script -> `eval/RESULTS.md` (precision/recall per type, dev + held-out)
- [ ] Improve weakest types until plateau / structured types >= 95%
- [ ] Phase 1 security + code review, fixes

## Phase 2: extension
- [ ] Manifest V3, minimal permissions, esbuild build
- [ ] Site adapters: chatgpt.com, claude.ai
- [ ] Intercept send, replace, preview with undo-for-this-message
- [ ] Restore real values in displayed replies
- [ ] Popup: on/off + per-type toggles
- [ ] Unit tests for the extension logic (jsdom)
- [ ] Test in Chrome (DevTools MCP) on a local mock page: console clean, zero network requests
- [ ] Phase 2 security + code review, fixes

## Phase 3: polish
- [ ] README (what/why/install/results table/limitations/GIF placeholder/privacy)
- [ ] Privacy policy page (`docs/privacy.html` + `PRIVACY.md`)
- [ ] CI runs tests + eval
- [ ] Final security + code review, findings fixed or documented
- [ ] DECISIONS.md, EXPLAINED.md, X-POSTS.md complete

## Needs the user
- [ ] Logged-in tests on chatgpt.com and claude.ai
- [ ] Demo GIF
- [ ] Chrome Web Store publishing
