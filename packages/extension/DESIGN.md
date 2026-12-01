---
name: Waakhond
description: A Dutch modernist form that sits between you and the chatbot and numbers every value it replaces.
colors:
  signal-yellow: "#ffd21f"
  band-ink: "#141410"
  paper: "#ffffff"
  form-grey: "#f6f5f0"
  ink: "#141410"
  ink-quiet: "#55544c"
  rule: "rgb(20 20 16 / 0.14)"
  rule-strong: "rgb(20 20 16 / 0.32)"
  field-fill: "#fff4c2"
  ochre-mark: "#8a6a00"
  paper-dark: "#1c1c19"
  form-grey-dark: "#24241f"
  ink-dark: "#f2f0e8"
  ink-quiet-dark: "#b4b1a5"
  rule-dark: "rgb(242 240 232 / 0.13)"
  rule-strong-dark: "rgb(242 240 232 / 0.30)"
  field-fill-dark: "rgb(255 210 31 / 0.16)"
typography:
  headline:
    fontFamily: "Waakhond Grotesk, Helvetica Neue, Helvetica, Arial, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Waakhond Grotesk, Helvetica Neue, Helvetica, Arial, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Waakhond Grotesk, Helvetica Neue, Helvetica, Arial, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
  body-message:
    fontFamily: "Waakhond Grotesk, Helvetica Neue, Helvetica, Arial, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Waakhond Grotesk, Helvetica Neue, Helvetica, Arial, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.3
  label-row:
    fontFamily: "Waakhond Grotesk, Helvetica Neue, Helvetica, Arial, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 650
    lineHeight: 1.3
  hint:
    fontFamily: "Waakhond Grotesk, Helvetica Neue, Helvetica, Arial, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: 1.4
  field:
    fontFamily: "ui-monospace, SF Mono, Cascadia Mono, Menlo, Consolas, monospace"
    fontSize: "11.5px"
    fontWeight: 400
    letterSpacing: "0"
    fontFeature: "\"tnum\" 1"
  field-small:
    fontFamily: "ui-monospace, SF Mono, Cascadia Mono, Menlo, Consolas, monospace"
    fontSize: "10.5px"
    fontWeight: 400
    fontFeature: "\"tnum\" 1"
rounded:
  field: "2px"
  control: "4px"
  sheet: "6px"
  switch: "10px"
spacing:
  hair: "1px"
  xs: "4px"
  sm: "8px"
  md: "10px"
  lg: "12px"
  gutter: "14px"
  control-height: "32px"
  control-height-popup: "30px"
  panel-width: "440px"
  popup-width: "340px"
components:
  form-band:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.band-ink}"
    typography: "{typography.title}"
    padding: "11px 14px 10px"
  panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    width: "{spacing.panel-width}"
  panel-dark:
    backgroundColor: "{colors.paper-dark}"
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.sheet}"
    width: "{spacing.panel-width}"
  field-tag:
    backgroundColor: "{colors.field-fill}"
    textColor: "{colors.ink}"
    typography: "{typography.field}"
    rounded: "{rounded.field}"
    padding: "1px 5px"
  field-tag-dark:
    backgroundColor: "{colors.field-fill-dark}"
    textColor: "{colors.ink-dark}"
    typography: "{typography.field}"
    rounded: "{rounded.field}"
    padding: "1px 5px"
  section-number:
    textColor: "{colors.ink}"
    typography: "{typography.field-small}"
    rounded: "{rounded.field}"
    padding: "0 4px"
  field-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "7px 8px"
  preview:
    backgroundColor: "{colors.form-grey}"
    textColor: "{colors.ink}"
    typography: "{typography.body-message}"
    padding: "10px 14px 12px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "{spacing.control-height}"
  button-primary-dark:
    backgroundColor: "{colors.ink-dark}"
    textColor: "{colors.paper-dark}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "{spacing.control-height}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "{spacing.control-height}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "{spacing.control-height}"
  button-quiet-hover:
    backgroundColor: "{colors.form-grey}"
  switch-on:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.switch}"
    width: "36px"
    height: "20px"
  switch-on-dark:
    backgroundColor: "{colors.signal-yellow}"
    rounded: "{rounded.switch}"
    width: "36px"
    height: "20px"
  switch-small:
    rounded: "{rounded.switch}"
    width: "30px"
    height: "18px"
  notice:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sheet}"
    padding: "11px 14px 12px"
    width: "{spacing.panel-width}"
---

# Design System: Waakhond

## Overview

**Creative North Star: "The Numbered Form"**

Waakhond looks like a well-set Dutch modernist form of the Total Design and Studio Dumbar years: a signal-yellow form-type band across the top, paper underneath, hairline rules that box the content, and a numbered field for every value that gets replaced. `[PERSOON_1]` is not a "token" or a "badge"; it is field PERSOON 1 on the form. The whole system follows from that reading. The user is mid-task in ChatGPT or Claude, so the form is small, dense and quiet: one question per message, answered with Enter or Esc, gone the moment it is answered.

The density is office-form density, not dashboard density. Type sits at fixed pixel sizes between 10.5px and 16px, rows are ruled with 1px lines, and the single horizontal gutter (14px) aligns the band, the rows, the preview and the action row on one edge. Yellow is a working colour: it marks the band, fills the field tags, and in dark themes carries focus and the on-state of switches. Everything else is ink, a warmer quiet ink for labels, and two paper tones.

The confirmed rejection, from the direction contract: not the category default of a floating rounded card with a gradient shield icon and a coloured "Protected!" toast. And, from PRODUCT.md: nothing that resembles a real Dutch organisation's branding (Rijksoverheid, Belastingdienst, banks). The form is generic modernist, not a government look-alike.

**Key Characteristics:**
- A signal-yellow form band heads every surface (panel, notice, popup), in light and dark alike.
- Every replaced value is shown as a boxed monospace field tag (`PERSOON_1`), in the table and inline in the message preview.
- Hairline 1px rules build the boxes; there are no cards inside the form.
- One grotesk (bundled Hanken Grotesk, registered as "Waakhond Grotesk") for words, system monospace with tabular figures for codes.
- Standard controls only: real checkboxes, real buttons, real switches (checkbox with `role="switch"`).
- Theme follows the host page's actual background, not the OS setting.

## Colors

A restrained warm-neutral palette with one working accent: signal yellow, never used for decoration.

### Primary
- **Signal Yellow** (`signal-yellow`): the form band on every surface, the `::selection` highlight, the switch on-state and focus outline in dark themes, the dotted underline of restored values on dark pages, and (as a 16% tint) the field-tag fill in dark themes. It never changes between light and dark; the band is the product's one constant.
- **Band Ink** (`band-ink`): text and controls set on the yellow band. Contrast on the band is 12.7:1.

### Neutral
- **Paper** (`paper` / `paper-dark`): the sheet itself. White in light themes, a warm near-black in dark.
- **Form Grey** (`form-grey` / `form-grey-dark`): the second paper tone. Used for the message preview area and the quiet button's hover fill, so the preview reads as a separate part of the form.
- **Ink** (`ink` / `ink-dark`): body text, the primary button fill, the checkbox accent and focus outline in light themes, the switch on-track in light themes.
- **Quiet Ink** (`ink-quiet` / `ink-quiet-dark`): field-type labels, section headings, hints, the arrow, unticked originals. 7.6:1 on paper in light, 7.9:1 in dark, so quiet never means faint.
- **Hairline** (`rule` / `rule-dark`): the 1px rule between rows of the same section.
- **Strong Hairline** (`rule-strong` / `rule-strong-dark`): the 1px rule between sections (above the preview, above the actions, below each popup section) and the border of field tags, section numbers and the secondary button.
- **Field Fill** (`field-fill` / `field-fill-dark`): the pale yellow inside every field tag. In dark it is signal yellow at 16% over the paper.

### Tertiary
- **Ochre Mark** (`ochre-mark`): the dotted underline under a restored value in a chat reply on a light page (5.1:1 on white; the underline needs only 3:1). On dark pages the same underline uses Signal Yellow. This is the only place the system draws on the host's own page.

### Named Rules
**The Working Yellow Rule.** Signal yellow appears only where it does a job: the band, the field tags, selection, and focus or on-state in dark themes. If you cannot name the job, the yellow goes.

**The Same Band Rule.** The band is the same yellow with the same ink in light and dark themes. Only the paper underneath changes.

**The Host Decides Rule.** The in-page panel and notice take their theme from the chat site's computed background luminance, not from `prefers-color-scheme`, so they match the page the user is looking at. The popup, which has no host, follows `prefers-color-scheme`.

## Typography

**UI Font:** Waakhond Grotesk (bundled Hanken Grotesk, SIL OFL, variable 100–900) with Helvetica Neue, Helvetica, Arial, system-ui
**Field Font:** ui-monospace (SF Mono, Cascadia Mono, Menlo, Consolas)

**Character:** a plain Helvetica-class grotesk for every word, and a monospace for every code, so a field tag can never be mistaken for prose. The grotesk is bundled (inside `content.js` as a `FontFace`, and as a packaged woff2 for the popup) because the extension may load nothing remote, and without it Windows would fall back to Arial and the form would lose its lettering.

### Hierarchy
- **Headline** (700, 16px, -0.01em): the "Waakhond" wordmark in the popup band only.
- **Title** (700, 14px, 1.25, -0.005em): the band heading of the panel ("Waakhond controleert je bericht") and of notices.
- **Body** (400, 13px, 1.3 in the table, 1.4 in the popup): field originals, button labels, notice text, popup row names (at 500).
- **Body Message** (400, 13px, 1.55): the message preview, set looser because it carries inline field tags that need vertical room.
- **Label** (600, 12px): section headings in quiet ink ("Zo gaat je bericht weg", "Bescherming"); the band's count line at 400.
- **Label Row** (650, 12px, quiet ink): the field-type label in each panel row ("Naam", "BSN"). Semibold so the type reads as the field's printed caption.
- **Hint** (400, 11.5px, quiet ink): popup hints and examples, the footer privacy line. Single line, ellipsis when long.
- **Field** (mono 400, 11.5px, tabular figures): field tags in the panel and preview; the count number in the band at 12px/600.
- **Field Small** (mono, 10.5px): field tags in the popup type list, and section numbers at 600.

### Named Rules
**The Two Faces Rule.** Words in the grotesk, codes in the monospace. A placeholder, a section number or a count is always mono with tabular figures; a sentence never is.

**The Fixed Size Rule.** Sizes are fixed pixels from 10.5px to 16px. The surfaces are fixed-width overlays, not documents; nothing scales with the viewport.

## Layout

Both surfaces are fixed-width sheets. The panel is 440px wide (`min(440px, 100vw - 24px)`), at most `min(70vh, 560px)` tall, bottom-anchored 12px above the chat composer and centred on it, with a fallback to bottom-centre 24px from the edge. The popup is 340px wide and kept under Chrome's 600px popup height.

Everything aligns on one 14px horizontal gutter: band padding, the first and last table cells, the preview, the action row, popup sections and footer. Vertical rhythm is tight and slightly asymmetric, as on a printed form: band 11px top / 10px bottom, table cells 7px, preview 10px / 12px, actions 10px, popup sections 9px / 7px. Gaps inside rows are 8px (actions, brand, heading number) to 10–12px (popup row grid, band).

The panel is a vertical stack: band, scrolling body (field table, then preview), fixed action row. The field table has five columns: checkbox (34px), type label (shrink-to-fit), original (takes the rest, breaks only after `@ . - /`), arrow (22px), field tag (shrink-to-fit, never wraps). The action row puts the quiet and secondary buttons left and the primary button right (`margin-left: auto`). The popup is band, then numbered sections (1 Bescherming, 2 Soorten gegevens, 3 Dit tabblad), then a footer line; each switch row is a three-column grid: text, tag, switch.

### Named Rules
**The One Gutter Rule.** Every left edge on a surface sits on the same 14px gutter. A new block that starts anywhere else is wrong.

## Elevation & Depth

The form itself is flat: depth inside a surface comes from hairline rules and the second paper tone, never from shadows. The only shadow belongs to the whole sheet, because the panel and notice float over a page the extension does not own and must separate from it.

### Shadow Vocabulary
- **Sheet lift, light** (`box-shadow: 0 14px 36px rgb(0 0 0 / 0.20), 0 2px 6px rgb(0 0 0 / 0.10)`): the panel and notice on light pages.
- **Sheet lift, dark** (`box-shadow: 0 14px 36px rgb(0 0 0 / 0.55), 0 2px 6px rgb(0 0 0 / 0.35)`): the same on dark pages, deeper so it still reads.
- **Switch knob** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.3)`): the white knob of a popup switch, so it sits on the track.

### Named Rules
**The Flat Form Rule.** Inside the sheet nothing casts a shadow. Separation is a 1px rule (hairline within a section, strong hairline between sections) or the form-grey paper.

## Shapes

Square-cornered form geometry with barely softened edges. Field tags and section numbers are boxes with 2px corners and a 1px strong-hairline border. Buttons have 4px corners. The sheet (panel, notice) has 6px corners with `overflow: hidden` so the band is clipped to them. The only fully round shapes are the switch track (10px radius) and its circular knob. Rules are always 1px and full-width within their box. The toolbar icon is the field motif itself: a yellow tile, black square field brackets, and a bar inside.

## Components

### Form Band
The signature header. Signal-yellow strip, band ink text, title left, a status or control right.
- **Panel:** `11px 14px 10px` padding, baseline-aligned, title "Waakhond controleert je bericht" and a live count right: a boxed mono number (1px border at 45% band ink, 2px corners) followed by "velden vervangen" or "van N velden vervangen".
- **Notice:** `6px 6px 6px 14px` padding, centre-aligned, title "Waakhond" and a 28px-tall close button with a 14px stroked cross; hover fills `rgb(20 20 16 / 0.08)`.
- **Popup:** `12px 14px`, the 20px icon and the 16px wordmark left, the master switch right.

### Field Tag
The replaced value as a numbered form field: `PERSOON_1`, brackets stripped. Mono 11.5px, tabular figures, field-fill background, 1px strong-hairline border, 2px corners, `1px 5px` padding, never wraps. The same element appears inline in the message preview, so the user sees exactly where each field lands in the sent text. In the popup a smaller variant (10.5px, `1px 4px`) names the type (`PERSOON`, `BSN`).
- **Off:** when its row is unticked, the tag drops to 45% opacity (40% in the popup) and is struck through.

### Field Row (panel table)
One ruled row per replaced value: checkbox, type label (Label Row style), original value, a 16px stroked arrow in quiet ink, field tag. Hairline rule between rows, none under the last. The type label is the checkbox's `<label>`, so the whole caption is a click target.
- **Off:** the original turns quiet ink and the tag dims and strikes through; the count and the preview update live.

### Message Preview
Section on form-grey paper below a strong hairline, heading "Zo gaat je bericht weg" in Label style, then the outgoing message at 13px/1.55 with every placeholder set as an inline field tag. Scrolls at 128px.

### Buttons
- **Shape:** gently squared (4px), 32px tall in the panel, 30px in the popup, `0 12px` padding, 13px, no wrapping.
- **Primary:** ink fill, paper text, 600 weight. One per surface, at the right end of the action row ("Vervangen en versturen", becoming "Versturen zonder vervanging" when every row is unticked). Hover drops to 88% opacity. It takes focus when the panel opens.
- **Secondary:** transparent with a 1px strong-hairline border ("Origineel versturen", popup "Vergeet alles in dit tabblad"). Hover darkens the border to ink.
- **Quiet:** no border, no fill ("Terug"); hover fills form-grey.
- **Active:** every button presses down 1px. Transitions are 120ms ease-out on background and border colour.
- **Disabled (popup):** quiet ink at 60% opacity, default cursor.
- **Focus:** 2px solid outline, 2px offset, ink on light, signal yellow on dark.

### Checkbox
Native checkbox, 16px, `accent-color` ink on light and signal yellow on dark. No custom drawing.

### Switch (popup)
A real checkbox with `role="switch"`, invisible and stretched over a drawn track so the native control takes the pointer. Track 36×20px (small: 30×18px), 10px radius; knob 16px (small: 14px), white with the knob shadow, sliding 16px (small: 12px) over 160ms `cubic-bezier(0.16, 1, 0.3, 1)`; the track colour changes over 140ms ease-out.
- **On, light:** ink track, white knob. **On, dark:** signal-yellow track, band-ink knob. **On the band (both themes):** band-ink track; in dark the knob turns yellow.
- **Focus:** 2px outline on the track, 2px offset, band ink when on the band.

### Numbered Section (popup)
Each popup section opens with a Label heading preceded by its number in a boxed mono figure (10.5px/600, 1px strong-hairline border, 2px corners, `0 4px`), as on a printed form: 1 Bescherming, 2 Soorten gegevens, 3 Dit tabblad. Sections are divided by strong hairlines; rows within the type list by hairlines. Each type row reads name (500), synthetic example as a hint (linked with `aria-describedby`), type tag, switch.

### Notice
The same sheet as the panel with the band and one paragraph (13px/1.45, `11px 14px 12px`). `role="alert"`, dismissed by its close button or after 9 seconds. Same entry motion as the panel.

### Restored Value (in chat replies)
The only mark Waakhond makes on the host page. A restored value keeps the host's own font and colour and gains a 2px dotted underline, 3px offset, ink-skip off: ochre on light pages, signal yellow on dark. Its title reads "Waakhond: de AI zag [PLACEHOLDER]". The value renders inside a closed shadow root so the site's scripts never see it.

### Motion
One entry: the sheet rises 6px and fades from 40% opacity over 180ms `cubic-bezier(0.16, 1, 0.3, 1)`. No exit animation (the panel is removed the moment it is answered). All motion is switched off under `prefers-reduced-motion: reduce`.

## Do's and Don'ts

### Do:
- **Do** head every Waakhond surface with the signal-yellow form band in band ink, the same in light and dark.
- **Do** show every replaced value as a boxed mono field tag (`PERSOON_1`), both in its row and inline in the preview.
- **Do** separate parts of the form with 1px rules: hairline within a section, strong hairline between sections.
- **Do** keep every left edge on the 14px gutter.
- **Do** set codes, counts and section numbers in the monospace with tabular figures, and words in Waakhond Grotesk.
- **Do** use native controls: real checkboxes, real buttons, checkbox-backed switches with `role="switch"`.
- **Do** take the panel's theme from the host page's background, and switch focus and on-state to signal yellow on dark.
- **Do** keep one primary button per surface, ink-filled, at the right of the action row.
- **Do** turn off the entry animation and switch transitions under `prefers-reduced-motion`.

### Don't:
- **Don't** build the category default: a floating rounded card with a gradient shield icon and a coloured "Protected!" toast.
- **Don't** imitate a real organisation's look (Rijksoverheid, Belastingdienst, a bank): no crests, ribbons, house blues or logo-like marks.
- **Don't** use signal yellow as decoration, a background wash, or a second button colour; it does the band, the field tags, selection and dark-theme focus or on-state only.
- **Don't** add shadows inside the sheet; the sheet lift is the only elevation.
- **Don't** round containers past 6px or field tags past 2px; the switch is the only round shape.
- **Don't** change the host page's typography to show a restored value; the dotted underline is the whole mark.
- **Don't** let a field tag wrap or break mid-code.
