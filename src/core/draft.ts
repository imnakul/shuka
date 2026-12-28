import type { Undo } from "./edits";

/** The user's own writing, selected in a text box or a rich editor. */
export type Draft = { text: string; box: DOMRect; replace: (text: string) => Undo | undefined };

const SECRET = /^(?:cc-|one-time-code|current-password|new-password)/;

function insert(text: string): boolean {
  // Deprecated but still the one way that keeps the site's own undo and input handling working.
  return document.execCommand("insertText", false, text);
}

function draftInField(field: HTMLTextAreaElement | HTMLInputElement): Draft | undefined {
  if (field instanceof HTMLInputElement && !["text", "search"].includes(field.type)) return undefined;
  if (SECRET.test(field.autocomplete) || field.readOnly || field.disabled) return undefined;
  const { selectionStart: start, selectionEnd: end } = field;
  if (start === null || end === null || start === end) return undefined;
  const text = field.value.slice(start, end);
  const put = (from: number, to: number, value: string): void => {
    field.focus();
    field.setSelectionRange(from, to);
    if (insert(value)) return;
    field.setRangeText(value, from, to, "end");
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: value }));
  };
  return {
    text,
    box: field.getBoundingClientRect(),
    replace: (next) => {
      if (!field.isConnected || field.value.slice(start, end) !== text) return undefined;
      put(start, end, next);
      return () => { if (field.value.slice(start, start + next.length) === next) put(start, start + next.length, text); };
    },
  };
}

function draftInEditor(selection: Selection): Draft | undefined {
  if (selection.rangeCount === 0 || selection.isCollapsed) return undefined;
  const node = selection.anchorNode;
  const editor = (node instanceof HTMLElement ? node : node?.parentElement)?.closest<HTMLElement>("[contenteditable]:not([contenteditable=false])");
  if (!editor?.isContentEditable) return undefined;
  const range = selection.getRangeAt(0).cloneRange();
  const text = selection.toString();
  return {
    text,
    box: range.getBoundingClientRect(),
    replace: (next) => {
      if (!editor.isConnected || range.toString() === "") return undefined;
      editor.focus();
      const now = getSelection();
      now?.removeAllRanges();
      now?.addRange(range);
      if (!insert(next)) return undefined;
      return () => { editor.focus(); document.execCommand("undo"); };
    },
  };
}

export function currentDraft(): Draft | undefined {
  const active = document.activeElement;
  if (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) return draftInField(active);
  const selection = getSelection();
  return selection === null ? undefined : draftInEditor(selection);
}
