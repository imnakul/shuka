import type { JSX, SubmitEvent } from "react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import type { Settings } from "../../core/settings";
import { explainTrouble } from "../../core/trouble";
import { AiPicker, AiPickerLoading } from "../../ui/AiPicker";
import { Button, Field, Icon } from "../../ui/controls";
import { useRunner } from "../../ui/use-runner";
import { AddClaude } from "./AddClaude";
import { PowerSwitches } from "./PowerSwitches";
import { Setup } from "./Setup";

/** Finds the user's own AI through hari-runner, turns it on and off, and says plainly whether it works. */
export function Connect({ settings, change }: { settings: Settings; change: (next: Partial<Settings>) => void }): JSX.Element {
  const runner = useRunner(settings, change);
  const { result, isChecking, isOff, power, powerTrouble } = runner;
  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = { token: String(form.get("token")).trim(), port: Number(form.get("port")) };
    change(next);
    runner.recheck(next);
  };
  const isLooking = result.status === "checking";
  const connected = result.status === "ok";
  // Being off is no fault once it has worked: the switch says so, and turns it on.
  const trouble = result.status === "failed" && !isOff ? explainTrouble(result.code, result.message) : undefined;
  // The steps show until it works, and come back when something is missing. Not while checking, so nothing jumps.
  const needsSetup = result.status === "idle" || trouble !== undefined || powerTrouble?.code === "no_starter";

  return (
    <section className="dew grid gap-5 rounded-panel p-6">
      <div>
        <h2 className="type-title">{connected ? "Your AI is connected" : isOff ? "Your AI is turned off" : isLooking ? "Looking for your AI" : "Connect your AI"}</h2>
        <p className="type-reply text-muted">Shuka uses the AI plan you already pay for, through hari-runner, a small free app on this computer.</p>
      </div>
      {settings.connected && <PowerSwitches settings={settings} isOn={connected} isKnown={connected || isOff} power={power} trouble={powerTrouble} onTurn={runner.turn} onStartup={runner.setStartup} />}
      {isLooking && <AiPickerLoading />}
      {connected && <AiPicker settings={settings} change={change} providers={result.providers} />}
      {connected && result.startup !== undefined && result.providers.some(({ id }) => id === "claude") && (
        <AddClaude taken={result.providers.map(({ id }) => id)} isBusy={power !== undefined} onRestart={runner.restart} />
      )}
      {needsSetup && <Setup />}
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:flex">
          <Field className="sm:grow" label="Token" name="token" type="password" autoComplete="off" spellCheck={false} required defaultValue={settings.token} />
          <Field className="sm:w-30" label="Port" name="port" type="number" min={1} max={65_535} required defaultValue={settings.port} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" look={settings.connected ? "soft" : "solid"} busy={isChecking}>{isChecking ? "Checking…" : settings.connected ? "Check again" : "Connect"}</Button>
          <p role="status" className="type-note grid min-w-0 grow basis-60">
            {isChecking && <span className="appear text-muted">Asking each AI on this computer if it's ready. This can take about 10 seconds.</span>}
            {connected && !isChecking && <span className="appear inline-flex items-center gap-1.5"><Icon icon={Tick02Icon} size={18} />Connected</span>}
            {trouble !== undefined && <span className="appear"><strong className="block text-alert">{trouble.title}</strong>{trouble.help}</span>}
          </p>
        </div>
      </form>
    </section>
  );
}
