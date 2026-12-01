---
version: 1
slug: "src-content-review-panel-ts"
primary_target: "src/content/review-panel.ts"
related_targets: ["src/popup/popup.html"]
---

# Surface: review panel + toolbar popup

Mode: Operate. Users are mid-task in ChatGPT or Claude; the panel asks one question per message and disappears.

## Direction contract

THESIS: The redaction review reads as a well-set Dutch modernist form (Total Design / Studio Dumbar era government and PTT forms): every replaced value is a numbered field, so `[PERSOON_1]` is literally "field PERSOON 1". It refuses the category default of a floating rounded card with a gradient shield icon and a coloured "Protected!" toast.

OWN-WORLD: Signal-yellow form band (the form-type colour strip) over paper white or ink-black paper; hairline 1px rules forming boxes; a narrow field-number column; Helvetica/Univers-class grotesk for labels at fixed rem sizes, tabular monospace for codes and placeholders. Restrained neutrals, yellow does real jobs only: the band, the field tags, focus. Standard controls: real checkboxes, real buttons, real switches.

STORY: The user presses Enter; the band slides in above the composer and says how many fields will be replaced. Each row shows the original value, an arrow, and its field tag. They untick a row, or confirm with Enter, or send the original once, or go back with Esc. In the popup they see the switch, the eight field types as a numbered form section, and what this tab holds in memory.

FIRST VIEWPORT: Panel 400px wide, bottom-anchored above the composer: yellow band (title "Waakhond controleert je bericht", count right), then a ruled table of rows (checkbox · type label · original · arrow · field tag), then the message preview with placeholders set as boxed form fields, then the action row: primary "Vervangen en versturen" right, "Origineel versturen" and "Terug" left. Popup 340px: band with wordmark and master switch; section 1 Bescherming, 2 Soorten gegevens, 3 Dit tabblad; footer privacy line.

FORM: Dutch modernist form design; candidate 7 of 7 on the ordered list (assigned by roll). seed:981033dbc4c2e746

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Amendments after the finish review (round 1)

- Panel width is 440px, not 400px: at 400px the three actions ("Terug", "Origineel versturen", "Vervangen en versturen") could not sit on one line at 13px.
- The field-number column is carried by the field-tag column: each row's tag (`PERSOON_1`) is the field number, so a second numbered column would repeat it.
- Popup sections are numbered 1 Bescherming, 2 Soorten gegevens, 3 Dit tabblad, as specified.
- UI face: Hanken Grotesk (SIL OFL), bundled, so the form's grotesk lettering holds on Windows too.

