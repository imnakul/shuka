import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { shouldResume, startRunner } from "../core/power";
import { changeStartup, listProviders, readStartup, RunnerFailure, stopRunner, type Provider } from "../core/runner";
import type { Settings } from "../core/settings";

type Failed = { status: "failed"; code: string; message: string };
type Check = { status: "idle" | "checking" } | { status: "ok"; providers: Provider[]; startup: boolean | undefined } | Failed;
type Power = "turning-on" | "turning-off" | undefined;

const toFailed = (error: unknown): Failed =>
  error instanceof RunnerFailure ? { status: "failed", code: error.code, message: error.message } : { status: "failed", code: "unknown", message: "Something went wrong. Try again." };

async function look(settings: Settings): Promise<Check> {
  try {
    const providers = await listProviders(settings);
    return { status: "ok", providers, startup: await readStartup(settings) };
  } catch (error) {
    return toFailed(error);
  }
}

type Runner = {
  result: Check;
  /** The user asked for a check and it's still going. What was found before stays in `result`. */
  isChecking: boolean;
  /** hari-runner worked before and doesn't answer now. */
  isOff: boolean;
  power: Power;
  /** What went wrong with a switch, until the next try. */
  powerTrouble: Failed | undefined;
  recheck: (next?: Partial<Settings>) => void;
  turn: (on: boolean) => void;
  restart: () => void;
  setStartup: (enabled: boolean) => void;
};

/** hari-runner as Shuka's own pages see it: whether it answers, which AIs it has, and its switches. */
export function useRunner(settings: Settings, change: (next: Partial<Settings>) => void): Runner {
  const [result, setResult] = useState<Check>({ status: settings.token === "" ? "idle" : "checking" });
  const [isAsked, setIsAsked] = useState(false);
  const [power, setPower] = useState<Power>();
  const [powerTrouble, setPowerTrouble] = useState<Failed>();

  const update = useCallback(async (now: Settings): Promise<void> => {
    const next = await look(now);
    setResult(next);
    if (next.status === "ok" && (!now.connected || now.startup !== next.startup)) change({ connected: true, startup: next.startup });
  }, [change]);

  const act = async (step: Power, work: () => Promise<void>): Promise<void> => {
    setPower(step);
    setPowerTrouble(undefined);
    try {
      await work();
    } catch (error) {
      setPowerTrouble(toFailed(error));
    }
    await update(settings);
    setPower(undefined);
  };
  const restart = async (): Promise<void> => {
    setPower("turning-off");
    await stopRunner(settings);
    setPower("turning-on");
    await startRunner();
  };

  const onOpen = useEffectEvent(async (resume: boolean) => {
    if (resume) await act("turning-on", startRunner);
    else if (settings.token !== "") await update(settings);
  });
  // It may have been turned on or off, or an AI signed in, while the user was elsewhere.
  const onReturn = useEffectEvent(() => { if (!document.hidden && power === undefined && settings.token !== "") void update(settings); });
  useEffect(() => {
    void shouldResume().then((resume) => onOpen(resume));
    const back = (): void => onReturn();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);

  return {
    result,
    isChecking: isAsked || result.status === "checking",
    isOff: settings.connected && result.status === "failed" && result.code === "unreachable",
    power,
    powerTrouble,
    recheck: (next = {}) => {
      setPowerTrouble(undefined);
      const isSame = (next.token ?? settings.token) === settings.token && (next.port ?? settings.port) === settings.port;
      if (!isSame || result.status !== "ok") setResult({ status: "checking" });
      setIsAsked(true);
      void update({ ...settings, ...next }).finally(() => setIsAsked(false));
    },
    turn: (on) => void act(on ? "turning-on" : "turning-off", () => (on ? startRunner() : stopRunner(settings))),
    restart: () => void act("turning-off", restart),
    setStartup: (enabled) => void act(undefined, () => changeStartup(settings, enabled)),
  };
}
