import type { JSX } from "react";
import type { Settings } from "../../core/settings";
import { explainTrouble } from "../../core/trouble";
import { AiPicker } from "../../ui/AiPicker";
import { Button, Spinner } from "../../ui/controls";
import { useRunner } from "../../ui/use-runner";

/** The line under the question: which AI answers, or a way to turn it on. */
export function AiBar({ settings, change }: { settings: Settings; change: (next: Partial<Settings>) => void }): JSX.Element {
  const { result, isOff, power, powerTrouble, turn } = useRunner(settings, change);
  const problem = powerTrouble === undefined ? undefined : explainTrouble(powerTrouble.code, powerTrouble.message);
  return (
    <div className="grid min-h-10 content-center gap-2">
      {result.status === "checking" && <p role="status" className="appear type-note flex items-center gap-2 pl-3 text-muted"><Spinner size={16} />Looking for your AI…</p>}
      {result.status === "ok" && <AiPicker compact settings={settings} change={change} providers={result.providers} />}
      {isOff && (
        <div className="flex items-center justify-between gap-3 pl-1">
          <p role="status" className="type-note text-muted">hari-runner is off</p>
          <Button look="soft" disabled={power !== undefined} onClick={() => turn(true)}>{power === undefined ? "Turn on" : "Turning on…"}</Button>
        </div>
      )}
      <p role="alert" className="type-note px-1 empty:hidden">{problem !== undefined && <><strong className="block text-alert">{problem.title}</strong>{problem.help}</>}</p>
    </div>
  );
}
