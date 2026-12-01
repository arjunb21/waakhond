// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { readComposerText, writeComposerText } from "../src/content/editor.ts";

describe("readComposerText / writeComposerText", () => {
  it("reads and writes a textarea, firing an input event", () => {
    const ta = document.createElement("textarea");
    ta.value = "Hoi Sanne";
    let inputs = 0;
    ta.addEventListener("input", () => inputs++);
    expect(readComposerText(ta)).toBe("Hoi Sanne");
    writeComposerText(ta, "Hoi [PERSOON_1]");
    expect(ta.value).toBe("Hoi [PERSOON_1]");
    expect(inputs).toBe(1);
  });

  it("reads paragraphs of a contenteditable editor as lines", () => {
    const div = document.createElement("div");
    div.contentEditable = "true";
    div.innerHTML = "<p>Beste Sanne,</p><p>Groet</p>";
    expect(readComposerText(div)).toBe("Beste Sanne,\nGroet");
  });

  it("reads text outside paragraphs too: headings, list items, table cells and bare text", () => {
    const div = document.createElement("div");
    div.contentEditable = "true";
    div.innerHTML = "<h2>Dossier Sanne</h2>los 111222333<p>regel</p><table><tr><td>Daan</td></tr></table>";
    const text = readComposerText(div);
    for (const part of ["Dossier Sanne", "los 111222333", "regel", "Daan"]) expect(text).toContain(part);
  });

  it("writes lines back as paragraphs when no editor command is available", () => {
    const div = document.createElement("div");
    div.contentEditable = "true";
    document.body.append(div);
    writeComposerText(div, "Beste [PERSOON_1],\nGroet");
    expect(div.querySelectorAll("p")).toHaveLength(2);
    expect(readComposerText(div)).toBe("Beste [PERSOON_1],\nGroet");
  });

  it("escapes HTML in the written text", () => {
    const div = document.createElement("div");
    div.contentEditable = "true";
    document.body.append(div);
    writeComposerText(div, "<img src=x onerror=alert(1)>");
    expect(div.querySelector("img")).toBeNull();
    expect(readComposerText(div)).toBe("<img src=x onerror=alert(1)>");
  });
});
