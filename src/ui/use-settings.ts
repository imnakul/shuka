import { useCallback, useEffect, useState } from "react";
import { browser } from "wxt/browser";
import { loadSettings, onSettings, saveSettings, type Settings } from "../core/settings";
import { ALL_SITES } from "../core/tabs";

/** The saved settings, or `undefined` for the instant before they load. */
export function useSettings(): [Settings | undefined, (change: Partial<Settings>) => void] {
  const [settings, setSettings] = useState<Settings>();
  useEffect(() => {
    void loadSettings().then(setSettings);
    return onSettings(setSettings);
  }, []);
  const change = useCallback((next: Partial<Settings>) => {
    setSettings((now) => (now === undefined ? now : { ...now, ...next }));
    void saveSettings(next);
  }, []);
  return [settings, change];
}

/** Whether Shuka may be on every page, and a way to allow or stop that. */
export function useEverywhere(): [boolean | undefined, (on: boolean) => void] {
  const [allowed, setAllowed] = useState<boolean>();
  useEffect(() => {
    const check = (): void => void browser.permissions.contains(ALL_SITES).then(setAllowed);
    check();
    browser.permissions.onAdded.addListener(check);
    browser.permissions.onRemoved.addListener(check);
    return () => { browser.permissions.onAdded.removeListener(check); browser.permissions.onRemoved.removeListener(check); };
  }, []);
  const change = useCallback((on: boolean) => {
    void (on ? browser.permissions.request(ALL_SITES) : browser.permissions.remove(ALL_SITES)).catch(() => undefined);
  }, []);
  return [allowed, change];
}
