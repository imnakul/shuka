import { browser } from "wxt/browser";

declare const __BUILD__: string;
/** Which build this code came from. `wxt.config.ts` writes the same words to `build.txt`. */
export const BUILD = __BUILD__;

const KEY = "refresh";

/**
 * A copy loaded from a folder keeps running its old code after a new build, until someone reloads it by hand.
 * This does it for them. Copies from a store are left alone, as the browser updates those.
 */
export async function refreshIfOld(running: unknown): Promise<void> {
  // Without a network, Aside doesn't start a reloaded extension again.
  if (!navigator.onLine) return;
  const { installType } = await browser.management.getSelf();
  if (installType !== "development") return;
  // Missing while a build is being written, and in `npm run dev`, which refreshes by itself.
  const file = await fetch("/build.txt").catch(() => undefined);
  if (file?.ok !== true) return;
  const newest = await file.text();
  if (newest === running) return;
  // Once per build, so a mismatch can never reload forever.
  const { [KEY]: last } = await browser.storage.local.get(KEY);
  if ((last as { build?: unknown } | undefined)?.build === newest) return;
  const open = await browser.runtime.getContexts({});
  // A chat or an answer on its way would be lost. The next page tries again.
  if (open.some(({ contextType }) => contextType === "SIDE_PANEL" || contextType === "POPUP")) return;
  // Reloading closes the settings, so remember to open them again.
  const settings = open.some(({ contextType, documentUrl }) => contextType === "TAB" && documentUrl?.includes("/options.html") === true);
  await browser.storage.local.set({ [KEY]: { build: newest, settings } });
  browser.runtime.reload();
}

/** Opens the settings again if a refresh closed them. */
export async function finishRefresh(): Promise<void> {
  const { [KEY]: last } = await browser.storage.local.get(KEY);
  const { build, settings } = (last ?? {}) as { build?: string; settings?: boolean };
  if (settings !== true) return;
  await browser.storage.local.set({ [KEY]: { build, settings: false } });
  await browser.runtime.openOptionsPage();
}
