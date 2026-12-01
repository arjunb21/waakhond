/**
 * Styles for the in-page review panel and notices. They live in the panel's
 * shadow root, so the chat site's CSS cannot reach them and ours cannot leak out.
 *
 * Visual language: a Dutch modernist form. A signal-yellow form band, paper,
 * hairline rules, a field-number tag for every replaced value.
 */
export const PANEL_CSS = `
:host { all: initial; }

.panel, .notice {
  --band: #ffd21f;
  --band-ink: #141410;
  --paper: #ffffff;
  --paper-2: #f6f5f0;
  --ink: #141410;
  --ink-2: #55544c;
  --rule: rgb(20 20 16 / 0.14);
  --rule-strong: rgb(20 20 16 / 0.32);
  --tag-bg: #fff4c2;
  --shadow: 0 14px 36px rgb(0 0 0 / 0.20), 0 2px 6px rgb(0 0 0 / 0.10);
  --mono: ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;
  --sans: "Waakhond Grotesk", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif;

  box-sizing: border-box;
  font-family: var(--sans);
  color: var(--ink);
  background: var(--paper);
  border-radius: 6px;
  box-shadow: var(--shadow);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
.panel[data-theme="dark"], .notice[data-theme="dark"] {
  --paper: #1c1c19;
  --paper-2: #24241f;
  --ink: #f2f0e8;
  --ink-2: #b4b1a5;
  --rule: rgb(242 240 232 / 0.13);
  --rule-strong: rgb(242 240 232 / 0.30);
  --tag-bg: rgb(255 210 31 / 0.16);
  --shadow: 0 14px 36px rgb(0 0 0 / 0.55), 0 2px 6px rgb(0 0 0 / 0.35);
}
*, *::before, *::after { box-sizing: inherit; }
::selection { background: var(--band); color: var(--band-ink); }

.panel {
  position: fixed;
  z-index: 2147483647;
  width: min(440px, calc(100vw - 24px));
  max-height: min(70vh, 560px);
  display: flex;
  flex-direction: column;
  animation: enter 180ms cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes enter { from { transform: translateY(6px); opacity: 0.4; } }
@media (prefers-reduced-motion: reduce) { .panel { animation: none; } }

/* The form band: the form-type colour strip of a well-made Dutch form. */
.band {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 14px 10px;
  background: var(--band);
  color: var(--band-ink);
}
.band h2 {
  margin: 0;
  font-size: 14px;
  line-height: 1.25;
  font-weight: 700;
  letter-spacing: -0.005em;
}
.count {
  font-size: 12px;
  white-space: nowrap;
}
.count b {
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 1px 5px;
  margin-right: 4px;
  border: 1px solid rgb(20 20 16 / 0.45);
  border-radius: 2px;
}

.body { overflow: auto; scrollbar-width: thin; scrollbar-color: var(--rule-strong) transparent; }

/* Fields: one ruled row per replaced value. */
table { width: 100%; border-collapse: collapse; font-size: 13px; line-height: 1.3; }
caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
td, th { padding: 7px 8px; border-bottom: 1px solid var(--rule); text-align: left; vertical-align: middle; }
tr:last-child td, tr:last-child th { border-bottom: 0; }
td.pick { width: 34px; padding-left: 14px; padding-right: 0; }
th.kind { width: 1%; white-space: nowrap; font-weight: 650; color: var(--ink-2); font-size: 12px; }
th.kind label { font-weight: inherit; }
td.original {
  width: 100%;
  overflow-wrap: break-word;
  font-variant-numeric: tabular-nums;
}
td.arrow { width: 22px; padding: 0; color: var(--ink-2); }
td.arrow svg { display: block; }
td.target { width: 1%; padding-right: 14px; white-space: nowrap; }
tr.off td.original { color: var(--ink-2); }
tr.off .tag { opacity: 0.45; text-decoration: line-through; }

input[type="checkbox"] {
  width: 16px; height: 16px; margin: 0; display: block;
  accent-color: var(--ink);
  cursor: pointer;
}
.panel[data-theme="dark"] input[type="checkbox"] { accent-color: var(--band); }

/* The field tag: the replaced value as a numbered form field. */
.tag, .field {
  font-family: var(--mono);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;
  background: var(--tag-bg);
  border: 1px solid var(--rule-strong);
  border-radius: 2px;
  padding: 1px 5px;
  white-space: nowrap;
}

.preview { padding: 10px 14px 12px; border-top: 1px solid var(--rule-strong); background: var(--paper-2); }
.preview h3 { margin: 0 0 6px; font-size: 12px; font-weight: 600; color: var(--ink-2); }
.message {
  margin: 0;
  max-height: 128px;
  overflow: auto;
  font-size: 13px;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
  scrollbar-color: var(--rule-strong) transparent;
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--rule-strong);
}
.actions .primary { margin-left: auto; }

button {
  font: inherit;
  white-space: nowrap;
  font-size: 13px;
  line-height: 1;
  height: 32px;
  padding: 0 12px;
  border-radius: 4px;
  cursor: pointer;
  color: var(--ink);
  background: transparent;
  border: 1px solid transparent;
  transition: background-color 120ms ease-out, border-color 120ms ease-out;
}
button:hover { background: var(--paper-2); }
button.secondary { border-color: var(--rule-strong); }
button.secondary:hover { border-color: var(--ink); background: transparent; }
button.primary { background: var(--ink); color: var(--paper); font-weight: 600; }
button.primary:hover { background: var(--ink); opacity: 0.88; }
button:active { transform: translateY(1px); }

:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.panel[data-theme="dark"] :focus-visible { outline-color: var(--band); }

/* Notices: the same form band as the panel, then one line of text. */
.notice {
  position: fixed;
  z-index: 2147483647;
  width: min(440px, calc(100vw - 24px));
  animation: enter 180ms cubic-bezier(0.16, 1, 0.3, 1);
}
.notice .band { align-items: center; padding: 6px 6px 6px 14px; }
.notice .band button { color: var(--band-ink); height: 28px; padding: 0 7px; }
.notice .band button:hover { background: rgb(20 20 16 / 0.08); }
.notice p { margin: 0; padding: 11px 14px 12px; font-size: 13px; line-height: 1.45; }
@media (prefers-reduced-motion: reduce) { .notice { animation: none; } }
`;
