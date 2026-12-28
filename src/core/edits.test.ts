import { beforeEach, describe, expect, it } from "vitest";
import { applyEdits, changedElement, parsePageChange, replaceText, showOriginal } from "./edits";

beforeEach(() => { document.body.innerHTML = '<p id="a" class="x">One <a href="#">link</a></p><p id="b" style="color: red;">Two</p>'; });
const el = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
const answer = (edits: unknown[]): string => JSON.stringify({ reply: "Done", edits });

describe("parsePageChange", () => {
  it("keeps good edits and drops bad ones", () => {
    const change = parsePageChange(answer([
      { action: "style", id: "e1", text: "", property: "font-size", value: "20px" },
      { action: "style", id: "e1", text: "", property: "position", value: "fixed" },
      { action: "script", id: "e1", text: "alert(1)", property: "", value: "" },
    ]));
    expect(change?.edits).toHaveLength(1);
  });
  it.each(["url(https://evil.test)", "red; background: blue", "image-set('x')", "var(--x)", "red}body{"])("refuses the value %s", (value) => {
    expect(parsePageChange(answer([{ action: "style", id: "e1", text: "", property: "color", value }]))?.edits).toEqual([]);
  });
  it("returns nothing for an answer that is not the agreed shape", () => {
    expect(parsePageChange("Sure! Here you go")).toBeUndefined();
    expect(parsePageChange('{"reply":1}')).toBeUndefined();
  });
});

describe("changing the page", () => {
  it("puts everything back exactly, even with several edits on one element", () => {
    const before = document.body.innerHTML;
    const { count, undo } = applyEdits([
      { action: "style", id: "b", property: "color", value: "blue" },
      { action: "style", id: "b", property: "color", value: "green" },
      { action: "text", id: "a", text: "New" },
      { action: "hide", id: "b" },
      { action: "hide", id: "missing" },
    ], (id) => document.getElementById(id) ?? undefined);
    expect(count).toBe(2);
    expect(el("b").style.display).toBe("none");
    undo();
    expect(document.body.innerHTML).toBe(before);
  });
  it("brings back one changed paragraph, and undoing the rest later does no harm", () => {
    const before = document.body.innerHTML;
    const { undo } = applyEdits([{ action: "text", id: "a", text: "New a" }, { action: "text", id: "b", text: "New b" }], (id) => document.getElementById(id) ?? undefined);
    showOriginal(el("a").nextElementSibling as HTMLElement);
    expect(el("a").style.display).toBe("");
    expect(el("b").style.display).toBe("none");
    undo();
    expect(document.body.innerHTML).toBe(before);
  });
  it("never hides or rewrites the whole page", () => {
    expect(applyEdits([{ action: "hide", id: "page" }, { action: "text", id: "page", text: "x" }], () => document.body).count).toBe(0);
  });
  it("shows new text as text, never as HTML", () => {
    replaceText([el("a")], "<img src=x onerror=alert(1)>");
    expect(document.querySelector("img")).toBeNull();
    expect(changedElement(el("a").nextElementSibling)?.textContent).toBe("<img src=x onerror=alert(1)>");
  });
});
