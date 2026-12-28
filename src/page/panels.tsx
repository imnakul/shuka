import { useEffect, useRef, useState, type JSX, type ReactNode } from "react";
import { QuillWrite02Icon, SidebarRight01Icon, TranslateIcon } from "@hugeicons/core-free-icons";
import { MAX_SELECTION, TONES, type Task, type Tone } from "../core/messages";
import type { Draft } from "../core/draft";
import { outlinePage } from "../core/page";
import { useAsk, useTalking, type AskState } from "../core/use-ask";
import { Button, Choice, CopyButton, IconButton } from "../ui/controls";
import { ShukaHead, type Mood } from "../ui/Shuka";
import { AskBox, Panel, PanelHeader, Reply, Trouble, Working } from "../ui/surfaces";
import type { Picked } from "./use-picked";

export type Shell = { instant: boolean; leaving: boolean; onClose: () => void; onSettings: () => void };

function useMood(state: AskState): Mood {
  const talking = useTalking(state);
  if (talking) return "talking";
  return state.status === "working" ? "thinking" : "calm";
}

/** Takes the keyboard when it opens and gives it back when it closes. */
function Dialog({ shell, title, mood, header, children }: { shell: Shell; title: string; mood: Mood; header?: ReactNode; children: ReactNode }): JSX.Element {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const before = document.activeElement;
    if (box.current?.contains((box.current.getRootNode() as ShadowRoot).activeElement) !== true) box.current?.focus({ preventScroll: true });
    return () => { if (before instanceof HTMLElement && before !== document.body) before.focus({ preventScroll: true }); };
  }, []);
  return (
    <Panel ref={box} role="dialog" aria-label={title} tabIndex={-1} instant={shell.instant} leaving={shell.leaving} className="grid w-panel max-w-full gap-4 outline-none">
      <PanelHeader title={title} mood={mood} onClose={shell.onClose}>{header}</PanelHeader>
      {children}
    </Panel>
  );
}

export type BarAction = "simplify" | "explain" | "translate" | "summarize" | "original" | Tone;

const TONE_LABEL: Record<Tone, string> = { casual: "Casual", clear: "Clear", shorter: "Shorter" };

/** The small bar by selected text. Page text gets reading help; your own draft gets writing help. */
export function SelectionBar({ picked, leaving, language, onAction }: { picked: Picked; leaving: boolean; language: string; onAction: (action: BarAction) => void }): JSX.Element {
  const tooLong = picked.text.length > MAX_SELECTION;
  return (
    <Panel
      role="toolbar"
      aria-label="Shuka"
      leaving={leaving}
      instant={picked.byKeyboard}
      // Pressing a button must not clear what the user selected.
      onMouseDown={(event) => event.preventDefault()}
      className="flex w-max max-w-full items-center gap-1 rounded-control p-1.5"
    >
      <ShukaHead size={28} className="mx-1.5" />
      {tooLong && (
        <>
          <p className="type-note px-1">That's a lot to read at once.</p>
          <Button onClick={() => onAction("summarize")}>Summarize page</Button>
        </>
      )}
      {!tooLong && picked.draft !== undefined && TONES.map((tone, index) => <Button key={tone} look={index === 0 ? "solid" : "quiet"} onClick={() => onAction(tone)}>{TONE_LABEL[tone]}</Button>)}
      {!tooLong && picked.draft === undefined && (
        <>
          {picked.changed === undefined ? <Button onClick={() => onAction("simplify")}>Simplify</Button> : <Button onClick={() => onAction("original")}>Show original</Button>}
          <Button look="quiet" onClick={() => onAction("explain")}>Explain</Button>
          <IconButton label={`Translate to ${language}`} icon={TranslateIcon} onClick={() => onAction("translate")} />
        </>
      )}
    </Panel>
  );
}

type AnswerProps = { shell: Shell; title: string; working: string; task: Task; quote?: string; after?: "example" | "sidebar"; onSidebar: () => void };

/** Explains, translates or summarizes without touching the page. */
export function AnswerPanel({ shell, title, working, task, quote, after, onSidebar }: AnswerProps): JSX.Element {
  const { state, start, stop, retry } = useAsk();
  useEffect(() => start(task), [start, task]);
  const { text } = state;
  return (
    <Dialog shell={shell} title={title} mood={useMood(state)} header={text !== "" && <CopyButton text={text} />}>
      {quote !== undefined && <blockquote className="type-note line-clamp-3 rounded-card bg-field px-3.5 py-2.5 text-muted">{quote}</blockquote>}
      {state.status === "working" && text === "" && <Working label={working} onStop={shell.onClose} />}
      {text !== "" && <Reply busy={state.status === "working"}>{text}</Reply>}
      {state.status === "failed" && <Trouble {...state} onRetry={retry} onSettings={shell.onSettings} />}
      {state.status === "idle" && <p className="type-note text-muted">Stopped.</p>}
      {state.status === "working" && text !== "" && <Button look="quiet" onClick={stop} className="justify-self-start">Stop</Button>}
      {state.status === "done" && after === "sidebar" && <Button look="soft" icon={SidebarRight01Icon} onClick={onSidebar} className="justify-self-start">Ask more in the sidebar</Button>}
      {state.status === "done" && after === "example" && task.kind === "explain" && (
        <Button
          look="soft"
          className="justify-self-start"
          onClick={() => start({ kind: "chat", messages: [{ role: "user", content: `Explain this: ${task.text}` }, { role: "assistant", content: text }, { role: "user", content: "Give me one short, everyday example of it." }] })}
        >
          Give an example
        </Button>
      )}
    </Dialog>
  );
}

/** Writes simpler words in place of the selected paragraphs. Small, because the result shows up in the page. */
export function SimplifyPanel({ shell, text, onDone }: { shell: Shell; text: string; onDone: (answer: string) => void }): JSX.Element {
  const { state, start, retry } = useAsk();
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);
  useEffect(() => start({ kind: "simplify", text }, (answer) => done.current(answer)), [start, text]);
  return (
    <Dialog shell={shell} title="Making it simpler" mood={useMood(state)}>
      {state.status === "failed" ? <Trouble {...state} onRetry={retry} onSettings={shell.onSettings} /> : <Working label="The new words will appear on the page." onStop={shell.onClose} />}
    </Dialog>
  );
}

/** Helps with the user's own draft. Changes the text box only when they press Replace, and never sends anything. */
export function RewritePanel({ shell, draft, firstTone, onReplace }: { shell: Shell; draft: Draft; firstTone: Tone; onReplace: (text: string) => boolean }): JSX.Element {
  const { state, start, retry } = useAsk();
  const [tone, setTone] = useState(firstTone);
  const [missed, setMissed] = useState(false);
  useEffect(() => start({ kind: "rewrite", text: draft.text, tone }), [start, draft, tone]);
  const { text } = state;
  return (
    <Dialog shell={shell} title="Your draft, reworded" mood={useMood(state)} header={state.status === "done" && <CopyButton text={text} />}>
      <Choice label="Tone" value={tone} onChange={setTone} options={TONES.map((value) => ({ value, label: TONE_LABEL[value] }))} />
      {state.status === "working" && text === "" && <Working label="Rewriting your draft…" onStop={shell.onClose} />}
      {text !== "" && <Reply busy={state.status === "working"}>{text}</Reply>}
      {state.status === "failed" && <Trouble {...state} onRetry={retry} onSettings={shell.onSettings} />}
      {missed && <p role="alert" className="type-note text-alert">Your draft changed in the meantime. Copy this version instead.</p>}
      {state.status === "done" && (
        <div className="flex flex-wrap gap-2">
          <Button icon={QuillWrite02Icon} onClick={() => setMissed(!onReplace(text))}>Replace draft</Button>
          <Button look="quiet" onClick={retry}>Try again</Button>
        </div>
      )}
    </Dialog>
  );
}

type ChangeResult = { reply: string; count: number };

/** Ask about the page, or say what should be different. */
export function AskPanel({ shell, onChange }: { shell: Shell; onChange: (answer: string, find: (id: string) => HTMLElement | undefined) => ChangeResult | undefined }): JSX.Element {
  const { state, start, stop, retry } = useAsk();
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<ChangeResult | undefined>();
  const send = (request: string): void => {
    const { outline, find } = outlinePage();
    setAsked(request);
    setResult(undefined);
    start({ kind: "page", request, title: document.title.slice(0, 500), outline }, (answer) => setResult(onChange(answer, find)));
  };
  const examples = ["What is this page about?", "Make the text bigger", "Hide the pictures"];
  return (
    <Dialog shell={shell} title={asked === "" ? "How can I help?" : "On this page"} mood={useMood(state)}>
      {asked === "" && (
        <div className="flex flex-wrap gap-2">
          {examples.map((example) => <Button key={example} look="soft" className="type-label min-h-10 px-3.5" onClick={() => send(example)}>{example}</Button>)}
        </div>
      )}
      {asked !== "" && <p className="type-message max-w-11/12 justify-self-end rounded-card bg-sprout px-3.5 py-2.5 wrap-anywhere">{asked}</p>}
      {state.status === "working" && <Working label="Looking at this page…" onStop={stop} />}
      {state.status === "done" && result !== undefined && <Reply>{result.reply}</Reply>}
      {state.status === "done" && result === undefined && <Trouble code="invalid_output" message="The answer came back in a shape Shuka can't use. Try again." onRetry={retry} onSettings={shell.onSettings} />}
      {state.status === "failed" && <Trouble {...state} onRetry={retry} onSettings={shell.onSettings} />}
      <AskBox autoFocus label="Ask, or say what to change" placeholder="Ask, or say what to change" busy={state.status === "working"} onSend={send} onStop={stop} />
    </Dialog>
  );
}
