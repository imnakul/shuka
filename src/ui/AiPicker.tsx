import { useEffect, useEffectEvent, useState, type JSX } from "react";
import { listModels, type Models, type Provider } from "../core/runner";
import { pickOf, type Choice, type Settings } from "../core/settings";
import { cn } from "./cn";
import { Select, SelectLoading, Spinner } from "./controls";

const EFFORTS: Record<string, string> = { xhigh: "Extra high" };
const effortName = (effort: string): string => EFFORTS[effort] ?? effort.charAt(0).toUpperCase() + effort.slice(1);

/** The efforts of the chosen model. When nobody knows which model it will be, only those that all models have. */
export function effortsFor({ list, usual }: Models, model: string): string[] {
  const chosen = list.find(({ id }) => id === (model === "" ? usual : model));
  if (chosen !== undefined) return chosen.efforts;
  return (list[0]?.efforts ?? []).filter((effort) => list.every(({ efforts }) => efforts.includes(effort)));
}

type AiPickerProps = { settings: Settings; change: (next: Partial<Settings>) => void; providers: Provider[]; compact?: boolean };

/** Keeps the picker's place while Shuka finds out which AIs there are. */
export function AiPickerLoading(): JSX.Element {
  return <div className="grid gap-4 sm:grid-cols-3"><SelectLoading label="AI" /><SelectLoading label="Model" /><SelectLoading label="Effort" /></div>;
}

/** Which AI answers, with which model and how much effort. Model and effort show only where the AI has them. */
export function AiPicker({ settings, change, providers, compact = false }: AiPickerProps): JSX.Element {
  const { token, port, provider, picks } = settings;
  const [models, setModels] = useState<{ of: string; found: Models | undefined; isLost?: boolean }>();
  const [note, setNote] = useState<string>();
  const chosen = providers.find(({ id }) => id === provider);
  const pick = pickOf(settings);
  const setPick = (next: Choice): void => change({ picks: { ...picks, [provider]: next } });

  // A model or AI that disappeared is replaced by the usual one, and the user hears about it.
  const settle = useEffectEvent((found: Models | undefined, isLost = false) => {
    setModels({ of: provider, found, isLost });
    if (found === undefined || found.list.length === 0) return;
    const isGone = pick.model !== "" && !found.list.some(({ id }) => id === pick.model);
    const model = isGone ? "" : pick.model;
    const effort = effortsFor(found, model).includes(pick.effort) ? pick.effort : "";
    if (isGone) setNote(`${pick.model} is no longer offered, so ${chosen?.label ?? provider} uses its usual model.`);
    if (model !== pick.model || effort !== pick.effort) setPick({ model, effort });
  });
  const forget = useEffectEvent(() => {
    setNote("The AI you chose is gone from hari-runner, so hari-runner chooses for now.");
    change({ provider: "default" });
  });
  const isKnown = provider === "default" || chosen !== undefined;
  useEffect(() => {
    let current = true;
    const load = isKnown && provider !== "default" ? listModels({ token, port }, provider) : Promise.resolve(undefined);
    void load.then((found) => { if (current) { if (isKnown) settle(found); else forget(); } }, () => { if (current) settle(undefined, true); });
    return () => { current = false; };
  }, [token, port, provider, isKnown]);

  const found = models?.of === provider ? models.found : undefined;
  const isLoading = provider !== "default" && models?.of !== provider;
  const efforts = found === undefined ? [] : effortsFor(found, pick.model);
  const usual = found?.list.find(({ id }) => id === found.usual)?.label;
  const help = note ?? (chosen === undefined || chosen.state === "ready" ? undefined : `${chosen.label}: ${chosen.help ?? chosen.reason ?? ""}`);
  const noModels = chosen === undefined || isLoading || (found?.list.length ?? 0) > 0 ? undefined
    : models?.isLost === true ? `Couldn't load the models of ${chosen.label}. It uses its usual one.`
    : found === undefined && settings.startup === undefined ? "Choosing a model and effort needs hari-runner 0.2 or newer. Yours is older, so the AI uses its usual model."
    : `${chosen.label} doesn't share its models, so it uses its usual one.`;
  const noteText = help ?? noModels ?? (!compact && provider === "default" ? "Choose an AI to pick its model and effort." : undefined) ?? (!compact && providers.some(({ state }) => state === "blocked") ? "To use a greyed out AI, sign in to it with its own app, or wait for its limit to end." : undefined);

  return (
    <div className="grid gap-2">
      <div className={cn("grid gap-4 sm:grid-cols-3", compact && "flex flex-wrap gap-1 sm:flex")}>
        <Select compact={compact} label="AI" value={provider} onChange={(event) => { setNote(undefined); change({ provider: event.target.value }); }}>
          <option value="default">{compact ? "Any AI" : "Let hari-runner choose"}</option>
          {providers.map(({ id, label, state, reason }) => (
            <option key={id} value={id} data-state={state} disabled={state === "blocked"}>{label}{reason !== undefined && ` (${reason.charAt(0).toLowerCase()}${reason.slice(1)})`}</option>
          ))}
        </Select>
        {isLoading && <><SelectLoading compact={compact} label="Model" /><SelectLoading compact={compact} label="Effort" /></>}
        {found !== undefined && found.list.length > 0 && (
          <Select compact={compact} label="Model" value={pick.model} onChange={(event) => {
            const model = event.target.value;
            setNote(undefined);
            setPick({ model, effort: effortsFor(found, model).includes(pick.effort) ? pick.effort : "" });
          }}>
            <option value="">Usual model{usual !== undefined && ` (${usual})`}</option>
            {found.list.map(({ id, label, isFree }) => <option key={id} value={id} data-tag={isFree ? "Free" : undefined}>{label}</option>)}
          </Select>
        )}
        {efforts.length > 0 && (
          <Select compact={compact} label="Effort" value={pick.effort} onChange={(event) => setPick({ ...pick, effort: event.target.value })}>
            <option value="">Usual effort</option>
            {efforts.map((effort) => <option key={effort} value={effort}>{effortName(effort)}</option>)}
          </Select>
        )}
      </div>
      <p role="status" className="type-note text-muted empty:hidden">{isLoading ? <span className="inline-flex items-center gap-2"><Spinner size={16} />Loading models…</span> : noteText}</p>
    </div>
  );
}
