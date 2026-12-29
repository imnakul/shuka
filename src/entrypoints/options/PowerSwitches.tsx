import type { JSX } from "react";
import type { Settings } from "../../core/settings";
import { explainTrouble } from "../../core/trouble";
import { Spinner, Switch } from "../../ui/controls";
import type { useRunner } from "../../ui/use-runner";

type Runner = ReturnType<typeof useRunner>;
type PowerSwitchesProps = {
  settings: Settings;
  isOn: boolean;
  /** False while Shuka is still finding out, or when something other than being off is wrong. */
  isKnown: boolean;
  power: Runner["power"];
  trouble: Runner["powerTrouble"];
  onTurn: Runner["turn"];
  onStartup: Runner["setStartup"];
};

/** Turns hari-runner on and off, now and whenever the computer starts. */
export function PowerSwitches({ settings, isOn, isKnown, power, trouble, onTurn, onStartup }: PowerSwitchesProps): JSX.Element {
  // Versions before 0.2 can't be switched from here. The setup command brings the newer one.
  const isOld = isOn && settings.startup === undefined;
  const problem = trouble === undefined ? undefined : explainTrouble(trouble.code, trouble.message);
  const now = power === "turning-on" ? "Turning on…" : power === "turning-off" ? "Turning off…" : isOld ? "This version can't be turned off from here. Update hari-runner to use these switches." : isOn ? "On, so Shuka can answer." : isKnown ? "Off. Shuka can't answer until you turn it on." : <span className="inline-flex items-center gap-2"><Spinner size={16} />Checking…</span>;
  return (
    <div className="grid gap-3 rounded-card bg-field p-4">
      <Switch label="hari-runner" note={now} checked={power === undefined ? isOn : power === "turning-on"} disabled={!isKnown || isOld || power !== undefined} onChange={(event) => onTurn(event.target.checked)} />
      <Switch
        label="Run at startup"
        note={isOn || settings.startup === undefined ? "Starts quietly when you sign in to this computer." : "Turn hari-runner on to change this."}
        checked={settings.startup ?? false}
        disabled={!isOn || isOld || power !== undefined}
        onChange={(event) => onStartup(event.target.checked)}
      />
      <p role="alert" className="type-note empty:hidden">{problem !== undefined && <><strong className="block text-alert">{problem.title}</strong>{problem.help}</>}</p>
    </div>
  );
}
