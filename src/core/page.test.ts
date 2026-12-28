import { beforeEach, describe, expect, it, vi } from "vitest";
import { blocksIn, declutter, outlinePage, readPage, textOf } from "./page";

const html = `<main><article><h1>Oceans</h1><p id="one">The <b>sea</b> is deep.</p><p id="two">It moves heat.</p>
<textarea>private draft</textarea><div contenteditable="true">secret note</div></article></main>
<aside id="side">Related</aside><div class="cookie-banner">We use cookies</div><div class="header-links">Menu</div>`;
beforeEach(() => {
  document.body.innerHTML = html;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 50));
});
const at = (id: string): Text => document.getElementById(id)?.firstChild as Text;

describe("reading", () => {
  it("never includes what the user typed", () => {
    const { text } = readPage();
    expect(text).toContain("The sea is deep.");
    expect(text).not.toMatch(/private|secret/);
  });
  it("finds the paragraphs a selection touches, without the one it only borders", () => {
    const range = document.createRange();
    range.setStart(at("one"), 1);
    range.setEnd(at("two"), 0);
    expect(blocksIn(range).map(({ id }) => id)).toEqual(["one"]);
    range.setEnd(at("two"), 3);
    expect(textOf(blocksIn(range))).toBe("The sea is deep.\n\nIt moves heat.");
  });
  it("lists parts with a way back to the element", () => {
    const { outline, find } = outlinePage();
    const heading = outline.find(({ tag }) => tag === "h1");
    expect(find(heading?.id ?? "")?.textContent).toBe("Oceans");
  });
});

describe("declutter", () => {
  it("hides noise, keeps the article and menu, and undoes", () => {
    const before = document.body.innerHTML;
    const { count, undo } = declutter();
    expect(count).toBe(2);
    expect(document.querySelector<HTMLElement>(".header-links")?.style.display).toBe("");
    undo();
    expect(document.body.innerHTML).toBe(before);
  });
});
