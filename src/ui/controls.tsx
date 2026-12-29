import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type JSX, type PointerEvent, type ReactNode } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { ArrowDown01Icon, Copy01Icon, Loading03Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "./cn";

export function Icon({ icon, size = 20, strokeWidth = 1.8, className }: { icon: IconSvgElement; size?: number; strokeWidth?: number; className?: string }): JSX.Element {
  return <HugeiconsIcon icon={icon} size={size} strokeWidth={strokeWidth} aria-hidden="true" className={cn("shrink-0", className)} />;
}

/** Something is on its way. Always next to words that say what. With less motion it fades instead of turning. */
export function Spinner({ size = 18 }: { size?: number }): JSX.Element {
  return <Icon icon={Loading03Icon} size={size} strokeWidth={2} className="animate-spin-fast calm:animate-pulse" />;
}

/** Stands where text will be. */
export function Bar({ className }: { className?: string }): JSX.Element {
  return <span aria-hidden="true" className={cn("block h-3 animate-pulse rounded-full bg-sprout calm:animate-none", className)} />;
}

const PRESS = "transition-[transform,background-color,color] duration-150 ease-out active:scale-96 calm:active:scale-100";

const BUTTON = {
  /** The one main thing to do. */
  solid: "bg-ink text-paper hover:bg-ink-hover active:bg-ink-press disabled:bg-off disabled:text-off-ink",
  soft: "bg-sprout text-ink hover:bg-leaf disabled:bg-off disabled:text-off-ink",
  quiet: "bg-transparent text-ink hover:bg-field disabled:text-off-ink",
} as const;

type ButtonProps = ComponentProps<"button"> & { look?: keyof typeof BUTTON; icon?: IconSvgElement; /** Working on it: shows a spinner and can't be pressed. */ busy?: boolean };

export function Button({ look = "solid", icon, busy = false, disabled, className, children, ...rest }: ButtonProps): JSX.Element {
  return (
    <button type="button" className={cn("type-action inline-flex min-h-10 items-center justify-center gap-2 rounded-control px-4 whitespace-nowrap disabled:active:scale-100", PRESS, BUTTON[look], className)} disabled={disabled === true || busy} {...rest}>
      {busy && <Spinner />}
      {icon !== undefined && !busy && <Icon icon={icon} size={18} strokeWidth={2} />}
      {children}
    </button>
  );
}

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children"> & { label: string; icon: IconSvgElement; look?: keyof typeof BUTTON };

export function IconButton({ label, icon, look = "quiet", className, ...rest }: IconButtonProps): JSX.Element {
  return (
    <button type="button" aria-label={label} title={label} className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-full disabled:active:scale-100", PRESS, BUTTON[look], className)} {...rest}>
      <Icon icon={icon} />
    </button>
  );
}

function useCopy(text: string): { copied: boolean; copy: () => void } {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1_600);
    return () => clearTimeout(timer);
  }, [copied]);
  return { copied, copy: () => void navigator.clipboard.writeText(text).then(() => setCopied(true), () => undefined) };
}

function CopyIcon({ copied, size }: { copied: boolean; size: number }): JSX.Element {
  const swap = "col-start-1 row-start-1 transition-[opacity,transform,filter] duration-200 ease-out calm:transition-none";
  return (
    <span className="inline-grid place-items-center">
      <Icon icon={Copy01Icon} size={size} className={cn(swap, copied && "scale-25 opacity-0 blur-xs")} />
      <Icon icon={Tick02Icon} size={size} className={cn(swap, !copied && "scale-25 opacity-0 blur-xs")} />
    </span>
  );
}

/** Copying as the main thing to do, in words. The width stays the same when they change. */
export function CopyTextButton({ text, label, onClick, ...rest }: Omit<ButtonProps, "icon" | "children"> & { text: string; label: string }): JSX.Element {
  const { copied, copy } = useCopy(text);
  return (
    <Button onClick={(event) => { copy(); onClick?.(event); }} {...rest}>
      <CopyIcon copied={copied} size={18} />
      <span className="grid justify-items-start">
        <span className={cn("col-start-1 row-start-1", copied && "invisible")}>{label}</span>
        <span className={cn("col-start-1 row-start-1", !copied && "invisible")}>Copied</span>
      </span>
    </Button>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }): JSX.Element {
  const { copied, copy } = useCopy(text);
  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : label}
      title={label}
      className={cn("inline-grid size-10 shrink-0 place-items-center rounded-full", PRESS, BUTTON.quiet)}
      onClick={copy}
    >
      <CopyIcon copied={copied} size={20} />
    </button>
  );
}

/** One line in a menu: an icon, what it does, and optionally a note under it. */
export function Row({ icon, children, note, className, ...rest }: ComponentProps<"button"> & { icon: IconSvgElement; note?: string }): JSX.Element {
  return (
    <button type="button" className={cn("type-label flex min-h-11 w-full items-center gap-3 rounded-card px-3 py-2 text-left text-ink hover:bg-field disabled:text-off-ink disabled:hover:bg-transparent disabled:active:scale-100", PRESS, className)} {...rest}>
      <Icon icon={icon} />
      <span className="min-w-0 grow">
        {children}
        {note !== undefined && <span className="type-note block text-muted">{note}</span>}
      </span>
    </button>
  );
}

export function Switch({ label, note, className, ...rest }: Omit<ComponentProps<"input">, "type"> & { label: string; note?: ReactNode }): JSX.Element {
  const noteId = useId();
  return (
    <label className={cn("flex min-h-11 items-center gap-4", rest.disabled && "text-off-ink", className)}>
      <span className="min-w-0 grow">
        <span className="type-label block">{label}</span>
        {note !== undefined && <span id={noteId} className="type-note block text-muted">{note}</span>}
      </span>
      <input type="checkbox" role="switch" aria-describedby={note === undefined ? undefined : noteId} className="peer sr-only" {...rest} />
      <span
        aria-hidden="true"
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full bg-muted transition-colors duration-150 peer-checked:bg-ink peer-disabled:bg-off peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-active",
          "after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-paper after:transition-transform after:duration-150 after:ease-out peer-checked:after:translate-x-5 peer-checked:after:bg-sprout calm:after:transition-none",
        )}
      />
    </label>
  );
}

type ChoiceProps<T extends string> = { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void };

/** Pick one of a few. The green slides to what you pick. */
export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>): JSX.Element {
  const name = useId();
  const list = useRef<HTMLDivElement>(null);
  const [clip, setClip] = useState<string>();
  useLayoutEffect(() => {
    const box = list.current;
    if (box === null) return;
    const measure = (): void => {
      const chosen = box.querySelector<HTMLElement>("label:has(:checked)");
      if (chosen !== null) setClip(`inset(0 ${box.clientWidth - chosen.offsetLeft - chosen.offsetWidth}px 0 ${chosen.offsetLeft}px round 20px)`);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [value]);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div ref={list} className="relative inline-flex rounded-control bg-field">
        <span aria-hidden="true" className={cn("absolute inset-0 bg-sprout calm:transition-none", clip === undefined ? "invisible" : "transition-[clip-path] duration-200 ease-out")} style={{ clipPath: clip }} />
        {options.map((option) => (
          <label key={option.value} className="type-label relative flex min-h-10 items-center rounded-control px-4 text-muted transition-colors duration-150 hover:text-ink has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-active">
            <input type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} className="sr-only" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const FIELD = "type-input min-h-11 w-full rounded-card border border-line bg-surface px-3.5 text-ink placeholder:text-muted";

export function Field({ label, note, className, ...rest }: ComponentProps<"input"> & { label: string; note?: ReactNode }): JSX.Element {
  const id = useId();
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="type-label">{label}</label>
      <input id={id} aria-describedby={note === undefined ? undefined : `${id}-note`} className={FIELD} {...rest} />
      {note !== undefined && <p id={`${id}-note`} className="type-note text-muted">{note}</p>}
    </div>
  );
}

/** Keeps a `Select`'s place until its choices are known. */
export function SelectLoading({ label, compact = false }: { label: string; compact?: boolean }): JSX.Element {
  if (compact) return <span aria-hidden="true" className="flex min-h-10 items-center px-3"><Bar className="w-18" /></span>;
  return (
    <div aria-hidden="true" className="grid min-w-0 content-start gap-1.5">
      <span className="type-label">{label}</span>
      <span className={cn(FIELD, "flex items-center")}><Bar className="w-3/5" /></span>
    </div>
  );
}

type SelectProps = Omit<ComponentProps<"select">, "onPointerDown" | "onKeyDown"> & { label: string; compact?: boolean };

/** Pick one of many. The list grows from the field, or just appears when a key opens it. `compact` is a quiet one for tight places, where only screen readers get the label. */
export function Select({ label, compact = false, className, children, ...rest }: SelectProps): JSX.Element {
  const id = useId();
  const opening = ({ currentTarget: field }: PointerEvent<HTMLSelectElement>): void => {
    delete field.dataset.instant;
    // The browser puts the list above when there is no room below. Only its options tell which it was.
    requestAnimationFrame(() => {
      const first = field.options[0]?.getBoundingClientRect();
      if (first !== undefined && first.height > 0) field.style.setProperty("--origin", first.top < field.getBoundingClientRect().top ? "bottom" : "top");
    });
  };
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <label htmlFor={id} className={compact ? "sr-only" : "type-label"}>{label}</label>
      <span className="grid items-center">
        <select id={id} title={compact ? label : undefined} className={cn(FIELD, "peer dropdown col-start-1 row-start-1 min-w-0 cursor-pointer pr-11 disabled:cursor-default disabled:text-off-ink", compact && "type-label min-h-10 rounded-control border-transparent bg-transparent pr-8 pl-3 hover:bg-field")} onPointerDown={opening} onKeyDown={(event) => { event.currentTarget.dataset.instant = ""; }} {...rest}>{children}</select>
        <Icon icon={ArrowDown01Icon} size={compact ? 16 : 20} className={cn("pointer-events-none col-start-1 row-start-1 justify-self-end", compact ? "mr-2.5" : "mr-3.5", " transition-transform duration-150 peer-open:rotate-180 peer-data-instant:transition-none calm:transition-none")} />
      </span>
    </div>
  );
}
