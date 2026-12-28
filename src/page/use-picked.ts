import { useEffect, useState } from "react";
import { currentDraft, type Draft } from "../core/draft";
import { changedElement } from "../core/edits";
import type { Rect } from "./place";

export type Picked = { place: Rect; text: string; range?: Range; draft?: Draft; changed?: HTMLElement; byKeyboard: boolean };

function readPicked(pointer: { x: number; y: number } | undefined): Picked | null {
  const byKeyboard = pointer === undefined;
  const draft = currentDraft();
  if (draft !== undefined) {
    if (draft.text.trim().length < 3) return null;
    const { left, right, top, bottom } = draft.box;
    // Text boxes do not say where in them the selection is, so stay near the pointer.
    const place = pointer === undefined ? { left, right, top, bottom } : { left: pointer.x, right: pointer.x, top: Math.max(top, pointer.y - 14), bottom: Math.min(bottom, pointer.y + 14) };
    return { place, text: draft.text, draft, byKeyboard };
  }
  const selection = getSelection();
  if (selection === null || selection.isCollapsed || selection.rangeCount === 0) return null;
  const text = selection.toString().trim();
  if (text.length < 3) return null;
  const range = selection.getRangeAt(0).cloneRange();
  const { left, right, top, bottom, width } = range.getBoundingClientRect();
  if (width === 0) return null;
  const changed = changedElement(range.commonAncestorContainer);
  return { place: { left, right, top, bottom }, text, range, byKeyboard, ...(changed === null ? {} : { changed }) };
}

/** What the user has selected, once they have finished selecting it. */
export function usePicked(on: boolean, host: HTMLElement): [Picked | null, (picked: null) => void] {
  const [picked, setPicked] = useState<Picked | null>(null);
  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();
    const options = { signal: stop.signal, capture: true, passive: true } as const;
    const ours = (event: Event): boolean => event.target === host;
    // The browser updates the selection just after the pointer lets go.
    addEventListener("pointerup", (event) => { if (!ours(event)) setTimeout(() => setPicked(readPicked({ x: event.clientX, y: event.clientY })), 0); }, options);
    addEventListener("pointerdown", (event) => { if (!ours(event)) setPicked(null); }, options);
    addEventListener("keyup", (event) => {
      if (ours(event)) return;
      if (event.key === "Shift" || (event.shiftKey && /^(Arrow|Home|End|Page)/.test(event.key)) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a")) setPicked(readPicked(undefined));
    }, options);
    addEventListener("keydown", (event) => { if (!ours(event) && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) setPicked(null); }, options);
    addEventListener("scroll", () => setPicked(null), options);
    addEventListener("resize", () => setPicked(null), options);
    return () => stop.abort();
  }, [on, host]);
  return [on ? picked : null, setPicked];
}
