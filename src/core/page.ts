import { MAX_PAGE_TEXT, MAX_SELECTION, type OutlineItem, type PageText } from "./messages";
import { hide, setStyle, type Undo } from "./edits";

const SKIP = "script,style,noscript,template,svg,canvas,input,select,textarea,[contenteditable=''],[contenteditable='true'],shuka-buddy";

export const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

const isShown = (element: Element): boolean =>
  element.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true;

/** Visible text only, without anything typed into fields. */
function visibleText(root: Element, limit: number): string {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const lines: string[] = [];
  let block: Element | undefined;
  let length = 0;
  for (let node = walker.nextNode(); node !== null && length < limit; node = walker.nextNode()) {
    const parent = node.parentElement;
    const text = squash(node.textContent ?? "");
    if (parent === null || text === "" || parent.closest(SKIP) !== null || !isShown(parent)) continue;
    const owner = blockOf(parent);
    if (owner === block && lines.length > 0) lines[lines.length - 1] += ` ${text}`;
    else lines.push(text);
    block = owner;
    length += text.length + 1;
  }
  return lines.join("\n").slice(0, limit);
}

export function readPage(): PageText {
  const main = document.querySelector("article") ?? document.querySelector("main,[role=main]") ?? document.body;
  let text = visibleText(main, MAX_PAGE_TEXT);
  if (text.length < 400 && main !== document.body) text = visibleText(document.body, MAX_PAGE_TEXT);
  return { title: document.title.slice(0, 500), text };
}

/** The paragraph-like box an element sits in. */
export function blockOf(element: Element): HTMLElement {
  let current = element;
  while (current.parentElement !== null && current !== document.body && getComputedStyle(current).display.startsWith("inline")) current = current.parentElement;
  return current as HTMLElement;
}

/** Every paragraph a selection touches, outermost only. */
export function blocksIn(range: Range): HTMLElement[] {
  const root = range.commonAncestorContainer;
  const found = new Set<HTMLElement>();
  const add = (node: Node): void => {
    if (node.parentElement !== null && squash(node.textContent ?? "") !== "" && node.parentElement.closest(SKIP) === null) found.add(blockOf(node.parentElement));
  };
  if (root.nodeType === Node.TEXT_NODE) add(root);
  else {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const touches = range.intersectsNode(node) && !(node === range.endContainer && range.endOffset === 0) && !(node === range.startContainer && range.startOffset === (node.textContent ?? "").length);
      if (touches) add(node);
    }
  }
  const all = [...found].filter((element) => element !== document.body);
  return all.filter((element) => !all.some((other) => other !== element && other.contains(element)));
}

export const textOf = (elements: readonly HTMLElement[]): string => elements.map((element) => squash(element.textContent ?? "")).join("\n\n").slice(0, MAX_SELECTION + 1);

const OUTLINE = "h1,h2,h3,p,li,blockquote,figure,img,aside,nav,header,footer,section,article,main,video,iframe,[role=complementary],[role=banner]";
const MAX_OUTLINE = 160;

/** A short list of the page's parts for the AI, and the way back from an id to the real element. */
export function outlinePage(): { outline: OutlineItem[]; find: (id: string) => HTMLElement | undefined } {
  const byId = new Map<string, HTMLElement>([["page", document.body]]);
  const outline: OutlineItem[] = [];
  const candidates = [...document.querySelectorAll<HTMLElement>(OUTLINE)].filter((element) => element.closest("shuka-buddy") === null && isShown(element));
  // What is on screen first, because that is what the user is talking about.
  const distance = (element: HTMLElement): number => {
    const box = element.getBoundingClientRect();
    return box.bottom < 0 ? -box.bottom : Math.max(0, box.top - innerHeight);
  };
  const near = new Set(candidates.map((element) => [distance(element), element] as const).sort(([a], [b]) => a - b).slice(0, MAX_OUTLINE).map(([, element]) => element));
  for (const element of candidates) {
    if (!near.has(element)) continue;
    const id = `e${outline.length + 1}`;
    const text = element instanceof HTMLImageElement ? element.alt : squash(element.textContent ?? "");
    byId.set(id, element);
    outline.push({ id, tag: element.tagName.toLowerCase(), text: text.slice(0, /^(P|LI|H\d|BLOCKQUOTE)$/.test(element.tagName) ? 280 : 80) });
  }
  return { outline, find: (id) => byId.get(id) };
}

const NOISE = /(?:^|[-_\s])(?:ads?|advert\w*|sponsor\w*|promo\w*|newsletter|subscribe|cookies?|consent|gdpr|outbrain|taboola|related|recommend\w*|social|share|sharing|popup|paywall-promo)(?:$|[-_\s])/i;
const PRECIOUS = "main,article,[role=main],h1,input[type=password]";

/** Hides ads, promos, cookie bars, related links and things stuck to the screen. Works without any AI. */
export function declutter(): { count: number; undo: Undo } {
  const total = Math.max(1, (document.body.textContent ?? "").length);
  const all = [...document.body.querySelectorAll<HTMLElement>("aside,[role=complementary],[role=dialog],iframe,div,section,ul,footer,ins")];
  const chosen: HTMLElement[] = [];
  let covered = false;
  for (const element of all) {
    if (chosen.some((other) => other.contains(element)) || element.closest("shuka-buddy") !== null) continue;
    if (element.matches(PRECIOUS) || element.querySelector(PRECIOUS) !== null) continue;
    const named = NOISE.test(`${element.id} ${element.getAttribute("class") ?? ""} ${element.getAttribute("aria-label") ?? ""}`);
    const side = element.matches("aside,[role=complementary]");
    const style = named || side ? undefined : getComputedStyle(element);
    const box = element.getBoundingClientRect();
    // A bar along the bottom or a box in a corner. Top bars usually hold the site's own menu, so they stay.
    const stuck = style?.position === "fixed" && box.top > innerHeight * 0.4 && box.height > 40;
    if (!named && !side && !stuck) continue;
    if (box.width * box.height === 0 || !isShown(element)) continue;
    if ((element.textContent ?? "").length / total > 0.4 && !stuck) continue;
    covered ||= stuck || element.matches("[role=dialog]") || getComputedStyle(element).position === "fixed";
    chosen.push(element);
  }
  const undos = chosen.map(hide);
  // Sites often lock scrolling behind a pop-up. With the pop-up gone, give scrolling back.
  if (covered) for (const root of [document.documentElement, document.body]) if (getComputedStyle(root).overflowY === "hidden") undos.push(setStyle(root, "overflow", "auto"));
  return { count: chosen.length, undo: () => { undos.reverse().forEach((undo) => undo()); } };
}
