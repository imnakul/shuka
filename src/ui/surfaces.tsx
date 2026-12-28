import { useEffect, useRef, useState, type ComponentProps, type JSX, type ReactNode } from "react";
import { ArrowUp02Icon, Cancel01Icon, StopIcon } from "@hugeicons/core-free-icons";
import { explainTrouble } from "../core/trouble";
import { cn } from "./cn";
import { Button, IconButton } from "./controls";
import { Shuka, ShukaHead, type Mood, type Pose } from "./Shuka";

/** Keeps something on screen a moment longer so it can leave smoothly. */
export function useLeaving<T>(value: T | null, ms: number): { shown: T | null; leaving: boolean } {
  const [kept, setKept] = useState(value);
  if (value !== null && value !== kept) setKept(value);
  useEffect(() => {
    if (value !== null || kept === null) return;
    const timer = setTimeout(() => setKept(null), ms);
    return () => clearTimeout(timer);
  }, [value, kept, ms]);
  return { shown: value ?? kept, leaving: value === null && kept !== null };
}

type PanelProps = ComponentProps<"section"> & { leaving?: boolean; instant?: boolean };

/** The Dew surface everything of Shuka's sits on. */
export function Panel({ leaving = false, instant = false, className, ...rest }: PanelProps): JSX.Element {
  return <section data-leaving={leaving || undefined} data-instant={instant || undefined} inert={leaving} className={cn("dew pop max-w-full rounded-panel p-5", className)} {...rest} />;
}

export function PanelHeader({ title, mood, pose = "slightly-right", onClose, children }: { title: string; mood?: Mood; pose?: Pose; onClose: () => void; children?: ReactNode }): JSX.Element {
  return (
    <header className="flex items-center gap-2">
      <Shuka size={44} mood={mood} pose={pose} />
      <h2 className="type-title min-w-0 grow">{title}</h2>
      <div className="-mr-2 flex">
        {children}
        <IconButton label="Close" icon={Cancel01Icon} onClick={onClose} />
      </div>
    </header>
  );
}

/** While the AI works. Lines stand where the answer will be. */
export function Working({ label, onStop }: { label: string; onStop: () => void }): JSX.Element {
  return (
    <div className="appear grid gap-3">
      <div aria-hidden="true" className="grid gap-2.5 py-1.5">
        {["w-full", "w-11/12", "w-3/5"].map((width) => <span key={width} className={cn("h-3 animate-pulse rounded-full bg-sprout calm:animate-none", width)} />)}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="type-note text-muted">{label}</p>
        <Button look="quiet" icon={StopIcon} onClick={onStop} className="-mr-2 [&_svg]:fill-current">Stop</Button>
      </div>
    </div>
  );
}

/** The AI's words. Always plain text, never HTML. */
export function Reply({ children, busy = false }: { children: string; busy?: boolean }): JSX.Element {
  return <p aria-live="polite" aria-busy={busy} className="appear type-reply wrap-anywhere whitespace-pre-line">{children}</p>;
}

/** What went wrong and the one thing to do about it. */
export function Trouble({ code, message, onRetry, onSettings }: { code: string; message: string; onRetry: () => void; onSettings: () => void }): JSX.Element {
  const { title, help, fix } = explainTrouble(code, message);
  return (
    <div role="alert" className="appear grid gap-3">
      <div>
        <h3 className="type-label text-alert">{title}</h3>
        <p className="type-reply">{help}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {fix === "settings" ? <Button onClick={onSettings}>Open settings</Button> : <Button onClick={onRetry}>Try again</Button>}
        {fix === "settings" && <Button look="quiet" onClick={onRetry}>Try again</Button>}
      </div>
    </div>
  );
}

type AskBoxProps = { label: string; placeholder: string; busy: boolean; onSend: (text: string) => void; onStop: () => void; autoFocus?: boolean };

/** Enter sends, Shift+Enter starts a new line. */
export function AskBox({ label, placeholder, busy, onSend, onStop, autoFocus = false }: AskBoxProps): JSX.Element {
  const [text, setText] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (autoFocus) input.current?.focus({ preventScroll: true }); }, [autoFocus]);
  const send = (): void => {
    if (busy || text.trim() === "") return;
    onSend(text.trim());
    setText("");
  };
  return (
    <form
      className="flex items-end gap-1 rounded-control border border-line bg-surface p-1 pl-4 has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-active"
      onSubmit={(event) => { event.preventDefault(); send(); }}
    >
      <div className="type-input grid min-h-10 min-w-0 grow items-center">
        {/* A hidden copy of the text gives the box its height. */}
        <span aria-hidden="true" className="invisible col-start-1 row-start-1 max-h-30 overflow-hidden py-2.5 wrap-anywhere whitespace-pre-wrap">{`${text} `}</span>
        <textarea
          ref={input}
          rows={1}
          value={text}
          maxLength={2_000}
          aria-label={label}
          placeholder={placeholder}
          className="col-start-1 row-start-1 size-full resize-none bg-transparent py-2.5 outline-none placeholder:text-muted"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            send();
          }}
        />
      </div>
      {busy ? <IconButton label="Stop" icon={StopIcon} look="soft" onClick={onStop} className="[&_svg]:fill-current" /> : <IconButton label="Send" icon={ArrowUp02Icon} look="solid" type="submit" disabled={text.trim() === ""} />}
    </form>
  );
}

export function Toast({ text, action, leaving, ...rest }: Omit<ComponentProps<"div">, "children"> & { text: string; action?: { label: string; run: () => void }; leaving: boolean }): JSX.Element {
  return (
    <div role="status" data-leaving={leaving || undefined} className="rise flex min-h-12 items-center gap-3 rounded-control bg-ink py-1 pr-1.5 pl-3 text-paper shadow-lift" {...rest}>
      <ShukaHead size={24} />
      <span className={cn("type-label", action === undefined && "pr-3")}>{text}</span>
      {action !== undefined && <Button look="quiet" onClick={action.run} className="text-sprout hover:bg-ink-hover">{action.label}</Button>}
    </div>
  );
}
