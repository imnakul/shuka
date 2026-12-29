import { useCallback, useEffect, useRef, useState, type JSX } from "react";
import { browser } from "wxt/browser";
import { applyEdits, parsePageChange, replaceText, showOriginal, type Undo } from "../core/edits";
import type { Corner, PageAction, Task, ToBackground, Tone } from "../core/messages";
import { MAX_SELECTION } from "../core/messages";
import { blockOf, blocksIn, declutter, readPage, squash, textOf } from "../core/page";
import type { Draft } from "../core/draft";
import type { PagePrefs } from "../core/settings";
import { Toast, useLeaving } from "../ui/surfaces";
import { Changes } from "./changes";
import { Launcher } from "./Launcher";
import { Menu, type MenuAction } from "./Menu";
import { Near } from "./Near";
import { AnswerPanel, AskPanel, RewritePanel, SelectionBar, SimplifyPanel, type BarAction, type Shell } from "./panels";
import type { Rect } from "./place";
import { usePicked, type Picked } from "./use-picked";

type View = { id: number; anchor?: Rect; instant: boolean } & (
  | { kind: "menu" }
  | { kind: "ask" }
  | { kind: "answer"; title: string; working: string; task: Task; quote?: string; after?: "example" | "sidebar" }
  | { kind: "simplify"; blocks: HTMLElement[]; text: string }
  | { kind: "rewrite"; draft: Draft; tone: Tone }
);
type NewView = View extends infer V ? (V extends View ? Omit<V, "id"> : never) : never;
type Note = { text: string; undo?: Undo };

const tell = (message: ToBackground): void => void browser.runtime.sendMessage(message).catch(() => undefined);
const settings = (): void => tell({ type: "open-settings" });
const sidebar = (): void => tell({ type: "open-sidebar" });

const TOAST_MS = 8_000;
const WANTED = { bar: 60, menu: 0, ask: 260, answer: 260, simplify: 200, rewrite: 300 } as const;

type AppProps = { host: HTMLElement; prefs: PagePrefs; arrive: boolean; /** On Shuka's own settings page, where there is no website to help with. */ home: boolean; /** Lets the toolbar popup and the shortcut act on this page. */ onReady: (run: (action: PageAction, byKeyboard: boolean) => void) => void };

export function App({ host, prefs, arrive, onReady, home }: AppProps): JSX.Element | null {
  const [view, setView] = useState<View | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [count, setCount] = useState(0);
  const [changes] = useState(() => new Changes(setCount));
  const [holding, setHolding] = useState(false);
  // Shuka moves at once. The saved corner follows, and every other page with it.
  const [corner, setCorner] = useState(prefs.corner);
  const [saved, setSaved] = useState(prefs.corner);
  if (saved !== prefs.corner) { setSaved(prefs.corner); setCorner(prefs.corner); }
  const tracked = useRef(new WeakMap<HTMLElement, Undo>());
  const nextId = useRef(0);
  const launcher = useRef<HTMLButtonElement>(null);
  const [picked, setPicked] = usePicked(prefs.selectionBar && !prefs.off && !home, host);

  const open = useCallback((next: NewView) => { nextId.current += 1; setView({ ...next, id: nextId.current } as View); }, []);
  /** Keyboard focus goes back to Shuka instead of getting lost with the panel. */
  const close = useCallback(() => {
    if (document.activeElement === host) launcher.current?.focus({ preventScroll: true });
    setView(null);
  }, [host]);

  const act = useCallback((action: PageAction, instant: boolean): void => {
    if (action === "ask") return open({ kind: "ask", instant });
    if (action === "summarize") return open({ kind: "answer", instant, title: "In short", working: "Reading this page…", task: { kind: "summarize", page: readPage() }, after: "sidebar" });
    const { count: hidden, undo } = declutter();
    setView(null);
    setNote(hidden === 0 ? { text: "Nothing distracting found" } : { text: hidden === 1 ? "Hid 1 distraction" : `Hid ${hidden} distractions`, undo: changes.add(undo) });
  }, [open, changes]);
  useEffect(() => onReady(act), [onReady, act]);

  useEffect(() => {
    if (view === null && picked === null) return;
    const stop = new AbortController();
    addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      close();
      setPicked(null);
    }, { signal: stop.signal, capture: true });
    // Menus close when you click elsewhere. Answers stay until you close them, because they took time to get.
    if (view?.kind === "menu") addEventListener("pointerdown", (event) => { if (event.target !== host) setView(null); }, { signal: stop.signal, capture: true });
    return () => stop.abort();
  }, [view, picked, host, setPicked, close]);

  useEffect(() => {
    if (note === null || holding) return;
    const timer = setTimeout(() => setNote(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [note, holding]);

  const onMove = (next: Corner): void => { setCorner(next); tell({ type: "move", corner: next }); };

  const onMenu = (action: MenuAction): void => {
    if (action === "sidebar") { close(); sidebar(); }
    else if (action === "settings") { close(); settings(); }
    else if (action === "off") { close(); tell({ type: "turn-off-here" }); }
    else if (action === "undo-all") { close(); changes.undoAll(); setNote({ text: "Everything is back" }); }
    else act(action, false);
  };

  const onBar = (from: Picked, action: BarAction): void => {
    setPicked(null);
    const { place: anchor, byKeyboard: instant, text, draft, range } = from;
    if (action === "summarize") return act("summarize", instant);
    if (action === "original") {
      if (from.changed !== undefined) (tracked.current.get(from.changed) ?? showOriginal)(from.changed);
      return setNote(null);
    }
    if (action === "casual" || action === "clear" || action === "shorter") {
      if (draft !== undefined) open({ kind: "rewrite", anchor, instant, draft, tone: action });
      return;
    }
    if (range === undefined) return;
    if (action === "simplify") {
      const blocks = blocksIn(range);
      const whole = textOf(blocks);
      if (blocks.length === 0) return;
      if (whole.length > MAX_SELECTION) return setNote({ text: "Pick a smaller part to simplify" });
      return open({ kind: "simplify", anchor, instant, blocks, text: whole });
    }
    if (action === "translate") return open({ kind: "answer", anchor, instant, title: `In ${prefs.language}`, working: "Translating…", quote: text, task: { kind: "translate", text, language: prefs.language } });
    const inside = range.commonAncestorContainer;
    const around = squash(blockOf(inside instanceof Element ? inside : (inside.parentElement ?? document.body)).textContent ?? "").slice(0, 2_000);
    open({ kind: "answer", anchor, instant, title: "In simple words", working: "Thinking it through…", quote: text, task: { kind: "explain", text, around }, after: "example" });
  };

  const onSimplified = (blocks: HTMLElement[], answer: string): void => {
    close();
    if (!blocks.every((block) => block.isConnected)) return setNote({ text: "The page changed, so nothing was replaced" });
    const undo = changes.add(replaceText(blocks, answer));
    const copy = blocks[0]?.nextElementSibling;
    if (copy instanceof HTMLElement) {
      tracked.current.set(copy, undo);
      copy.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    }
    setNote({ text: "Simplified for you", undo });
  };

  const onChange = (answer: string, find: (id: string) => HTMLElement | undefined): { reply: string; count: number } | undefined => {
    const change = parsePageChange(answer);
    if (change === undefined) return undefined;
    const applied = applyEdits(change.edits, find);
    if (applied.count > 0) setNote({ text: applied.count === 1 ? "Changed 1 part of the page" : `Changed ${applied.count} parts of the page`, undo: changes.add(applied.undo) });
    return { reply: change.reply, count: applied.count };
  };

  const bar = useLeaving(picked, 110);
  const panel = useLeaving(view, 110);
  const toast = useLeaving(note, 130);
  if (prefs.off) return null;

  const shell: Shell = { instant: panel.shown?.instant ?? false, leaving: panel.leaving, onClose: close, onSettings: settings };
  const shown = panel.shown;
  return (
    <>
      {prefs.showShuka && <Launcher button={launcher} corner={corner} onMove={onMove} onLift={() => { if (view !== null && view.anchor === undefined) close(); }} arrive={arrive} calm={prefs.reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches} open={view?.kind === "menu"} mood="calm" onClick={(byKeyboard) => (view !== null && view.anchor === undefined ? close() : open({ kind: "menu", instant: byKeyboard }))} />}
      {bar.shown !== null && (
        <Near corner={corner} anchor={bar.shown.place} wantedHeight={WANTED.bar}>
          <SelectionBar picked={bar.shown} leaving={bar.leaving} language={prefs.language} onAction={(action) => { if (bar.shown !== null) onBar(bar.shown, action); }} />
        </Near>
      )}
      {shown !== null && (
        <Near key={shown.id} corner={corner} anchor={shown.anchor} wantedHeight={WANTED[shown.kind]}>
          {shown.kind === "menu" && <Menu home={home} changes={count} instant={shown.instant} leaving={panel.leaving} onPick={onMenu} />}
          {shown.kind === "ask" && <AskPanel shell={shell} onChange={onChange} />}
          {shown.kind === "answer" && <AnswerPanel shell={shell} title={shown.title} working={shown.working} task={shown.task} quote={shown.quote} after={shown.after} onSidebar={sidebar} />}
          {shown.kind === "simplify" && <SimplifyPanel shell={shell} text={shown.text} onDone={(answer) => onSimplified(shown.blocks, answer)} />}
          {shown.kind === "rewrite" && (
            <RewritePanel
              shell={shell}
              draft={shown.draft}
              firstTone={shown.tone}
              onReplace={(text) => {
                const undo = shown.draft.replace(text);
                if (undo === undefined) return false;
                close();
                setNote({ text: "Draft replaced", undo });
                return true;
              }}
            />
          )}
        </Near>
      )}
      {toast.shown !== null && (
        <div className="pointer-events-none fixed inset-x-24 bottom-6 flex justify-center *:pointer-events-auto">
          <Toast onPointerEnter={() => setHolding(true)} onPointerLeave={() => setHolding(false)} text={toast.shown.text} leaving={toast.leaving} action={toast.shown.undo === undefined ? undefined : { label: "Undo", run: () => { toast.shown?.undo?.(); setNote(null); setHolding(false); } }} />
        </div>
      )}
    </>
  );
}
