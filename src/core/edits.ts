import { z } from "zod";

/** The only style properties the AI may touch. */
export const STYLE_PROPERTIES = [
  "color", "background-color", "font-size", "font-weight", "line-height", "letter-spacing", "text-align",
  "max-width", "padding", "margin", "border-radius", "opacity", "filter",
] as const;

/** Plain values only: no `url()` that could call out, no `var()`, nothing that could end the declaration. */
const SAFE_VALUE = /^(?!.*(?:url|image|var|env|attr|expression|element)\s*\()[a-z0-9#.,%()\s+/-]{1,80}$/i;

export const editSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("hide"), id: z.string() }),
  z.object({ action: z.literal("text"), id: z.string(), text: z.string().min(1).max(8_000) }),
  z.object({ action: z.literal("style"), id: z.string(), property: z.enum(STYLE_PROPERTIES), value: z.string().regex(SAFE_VALUE) }),
]);
export type Edit = z.infer<typeof editSchema>;

export type PageChange = { reply: string; edits: Edit[] };

/** One flat shape, because not every AI tool supports alternatives inside a schema. */
export const pageChangeJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["reply", "edits"],
  properties: {
    reply: { type: "string" },
    edits: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["action", "id", "text", "property", "value"],
        properties: {
          action: { type: "string", enum: ["hide", "text", "style"] },
          id: { type: "string" },
          text: { type: "string", description: "New text for `text`. Otherwise empty." },
          property: { type: "string", enum: ["", ...STYLE_PROPERTIES], description: "For `style`. Otherwise empty." },
          value: { type: "string", description: "Plain CSS value for `style`. Otherwise empty." },
        },
      },
    },
  },
} satisfies Record<string, unknown>;

const MAX_EDITS = 150;

/** Keeps the valid edits and drops the rest, so one bad suggestion does not lose the good ones. */
export function parsePageChange(answer: string): PageChange | undefined {
  let data: unknown;
  try {
    data = JSON.parse(answer);
  } catch {
    return undefined;
  }
  const outer = z.object({ reply: z.string().max(4_000), edits: z.array(z.unknown()) }).safeParse(data);
  if (!outer.success) return undefined;
  const edits = outer.data.edits.slice(0, MAX_EDITS).flatMap((edit) => {
    const parsed = editSchema.safeParse(edit);
    return parsed.success ? [parsed.data] : [];
  });
  return { reply: outer.data.reply, edits };
}

export type Undo = () => void;

export function setStyle(element: HTMLElement, property: string, value: string): Undo {
  const before = element.style.getPropertyValue(property);
  const priority = element.style.getPropertyPriority(property);
  element.style.setProperty(property, value, "important");
  return () => {
    if (before === "") element.style.removeProperty(property);
    else element.style.setProperty(property, before, priority);
    if (element.getAttribute("style") === "") element.removeAttribute("style");
  };
}

export const hide = (element: HTMLElement): Undo => setStyle(element, "display", "none");

const CHANGED = "data-shuka-changed";
const originals = new WeakMap<HTMLElement, Undo>();

/** The same change can be taken back from the toast, the menu or the text itself. Only the first counts. */
function once(run: Undo): Undo {
  let done = false;
  return () => {
    if (done) return;
    done = true;
    run();
  };
}

/**
 * Shows new text in place of some paragraphs. The originals are only hidden and a look-alike stands in,
 * so links, listeners and the site's own code keep working, and undo is exact.
 */
export function replaceText(elements: readonly HTMLElement[], text: string): Undo {
  const [first] = elements;
  if (first === undefined) return () => undefined;
  const copy = first.cloneNode(false) as HTMLElement;
  copy.removeAttribute("id");
  copy.setAttribute(CHANGED, "");
  copy.title = "Changed by Shuka";
  copy.textContent = text;
  copy.style.setProperty("white-space", "pre-line");
  // A green line beside the text, drawn outside the box so nothing on the page moves.
  copy.style.setProperty("border-image", "linear-gradient(#b3d89c, #b3d89c) 1 / 0 0 0 3px / 0 0 0 10px");
  first.after(copy);
  const undos = elements.map(hide);
  const undo = once(() => {
    undos.reverse().forEach((restore) => restore());
    copy.remove();
  });
  originals.set(copy, undo);
  return undo;
}

/** Brings back what one changed paragraph replaced. */
export const showOriginal = (changed: HTMLElement): void => originals.get(changed)?.();

export const changedElement = (node: Node | null): HTMLElement | null =>
  (node instanceof Element ? node : (node?.parentElement ?? null))?.closest<HTMLElement>(`[${CHANGED}]`) ?? null;

export function applyEdits(edits: readonly Edit[], find: (id: string) => HTMLElement | undefined): { count: number; undo: Undo } {
  const undos: Undo[] = [];
  const touched = new Set<string>();
  for (const edit of edits) {
    const element = find(edit.id);
    if (!element?.isConnected) continue;
    if (edit.id === "page" && edit.action !== "style") continue;
    if (edit.action === "hide") undos.push(hide(element));
    else if (edit.action === "text") undos.push(replaceText([element], edit.text));
    else undos.push(setStyle(element, edit.property, edit.value));
    touched.add(edit.id);
  }
  return { count: touched.size, undo: () => { undos.reverse().forEach((undo) => undo()); } };
}
