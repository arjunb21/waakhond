// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { placeholderOnPage } from "../src/content/reserved.ts";

describe("placeholderOnPage", () => {
  it("finds a placeholder in the page's text, bracketed or bare", () => {
    document.body.innerHTML = "<p>Ik heb [PERSOON_1] gebeld over BSN_2.</p>";
    expect(placeholderOnPage(document, "[PERSOON_1]")).toBe(true);
    expect(placeholderOnPage(document, "[BSN_2]")).toBe(true);
  });

  it("handles labels that contain underscores", () => {
    document.body.innerHTML = "<p>Born on [DATE_OF_BIRTH_2]</p>";
    expect(placeholderOnPage(document, "[DATE_OF_BIRTH_2]")).toBe(true);
    expect(placeholderOnPage(document, "[DATE_OF_BIRTH_1]")).toBe(false);
  });

  it("does not confuse PERSOON_1 with PERSOON_10", () => {
    document.body.innerHTML = "<p>[PERSOON_10]</p>";
    expect(placeholderOnPage(document, "[PERSOON_1]")).toBe(false);
  });

  it("ignores the user's own unsent text in the editor", () => {
    document.body.innerHTML = '<div contenteditable="true">[PERSOON_1]</div>';
    expect(placeholderOnPage(document, "[PERSOON_1]")).toBe(false);
  });
});
