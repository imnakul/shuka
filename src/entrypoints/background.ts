import { browser } from "wxt/browser";
import type { PublicPath } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { ASK_PORT } from "../core/ask";
import { taskSchema, toBackgroundSchema, type Reply } from "../core/messages";
import { toPrompt } from "../core/prompts";
import { ask, RunnerFailure } from "../core/runner";
import { BUILD, finishRefresh, refreshIfOld } from "../core/refresh";
import { loadSettings, onSettings, prefsFor, saveSettings } from "../core/settings";
import { ALL_SITES, currentTab, hostOf, tellPage, wakePage } from "../core/tabs";

const SCRIPT_ID = "shuka-everywhere";
const FONTS = ["quicksand-latin", "quicksand-latin-ext", "plus-jakarta-sans-latin", "plus-jakarta-sans-latin-ext"];

/** Runs Shuka on every page exactly while the user allows it. */
async function syncEverywhere(): Promise<void> {
  const allowed = await browser.permissions.contains(ALL_SITES);
  const existing = await browser.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  if (allowed && existing.length === 0) {
    await browser.scripting.registerContentScripts([{ id: SCRIPT_ID, js: ["shuka.js"], matches: ALL_SITES.origins, runAt: "document_idle" }]);
  } else if (!allowed && existing.length > 0) {
    await browser.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
  }
}

async function wakeOpenTabs(): Promise<void> {
  if (!(await browser.permissions.contains(ALL_SITES))) return;
  const tabs = await browser.tabs.query({ url: ALL_SITES.origins, discarded: false });
  await Promise.all(tabs.map((tab) => (tab.id === undefined ? undefined : wakePage(tab.id))));
}

/** Shuka flies in once per browser session on websites, and once on its own settings. Not on every page. */
async function firstArrival(where: "arrived" | "arrivedInSettings"): Promise<boolean> {
  const seen = await browser.storage.session.get(where);
  if (seen[where] === true) return false;
  await browser.storage.session.set({ [where]: true });
  return true;
}

async function fontFiles(): Promise<{ name: string; data: string }[]> {
  return Promise.all(
    FONTS.map(async (name) => {
      const response = await fetch(browser.runtime.getURL(`/fonts/${name}-wght-normal.woff2` as PublicPath));
      const bytes = new Uint8Array(await response.arrayBuffer());
      let text = "";
      for (let start = 0; start < bytes.length; start += 8_192) text += String.fromCharCode(...bytes.subarray(start, start + 8_192));
      return { name, data: btoa(text) };
    }),
  );
}

export default defineBackground(() => {
  /** Answers being written right now. */
  let jobs = 0;

  browser.runtime.onInstalled.addListener(({ reason }) => {
    // Tabs that were open before an update hold an old Shuka that can't do anything any more.
    void syncEverywhere().then(wakeOpenTabs);
    if (reason === "install") void browser.runtime.openOptionsPage();
    else void finishRefresh();
  });
  browser.runtime.onStartup.addListener(() => void syncEverywhere());
  browser.permissions.onAdded.addListener(({ origins = [] }) => { if (origins.length > 0) void syncEverywhere().then(wakeOpenTabs); });
  browser.permissions.onRemoved.addListener(() => void syncEverywhere());

  onSettings((settings) => {
    void browser.tabs.query({}).then((tabs) => {
      for (const tab of tabs) {
        if (tab.id === undefined) continue;
        // Most tabs have no Shuka to hear this. The page fills in whether it is turned off, as only it knows its address.
        void tellPage(tab.id, { type: "prefs", prefs: prefsFor(settings, undefined), offSites: settings.offSites }).catch(() => undefined);
      }
    });
  });

  browser.commands.onCommand.addListener((command) => {
    if (command !== "ask-shuka") return;
    void currentTab().then(async (tab) => {
      if (tab !== undefined && (await wakePage(tab.id))) await tellPage(tab.id, { type: "do", action: "ask", byKeyboard: true });
    }).catch(() => undefined);
  });

  browser.runtime.onMessage.addListener((raw: unknown, sender, respond: (reply: unknown) => void) => {
    const message = toBackgroundSchema.safeParse(raw);
    if (!message.success) return;
    const host = hostOf(sender.tab?.url ?? sender.url);
    switch (message.data.type) {
      case "hello":
        void loadSettings().then(async (settings) => {
          const prefs = prefsFor(settings, host);
          respond({ prefs, arrive: !prefs.off && prefs.showShuka && (await firstArrival(host === undefined ? "arrivedInSettings" : "arrived")) });
          if (jobs === 0) await refreshIfOld(BUILD);
        }).catch(() => undefined);
        return true;
      case "build":
        respond(BUILD);
        return;
      case "fonts":
        fontFiles().then(respond, () => respond([]));
        return true;
      case "open-sidebar":
        // Must run straight away: the browser only allows this right after a click.
        if (sender.tab?.windowId !== undefined) void browser.sidePanel.open({ windowId: sender.tab.windowId }).catch(() => undefined);
        return;
      case "open-settings":
        void browser.runtime.openOptionsPage();
        return;
      case "turn-off-here":
        if (host !== undefined) void loadSettings().then(({ offSites }) => saveSettings({ offSites: [...new Set([...offSites, host])] }));
        return;
      case "move":
        void saveSettings({ corner: message.data.corner });
        return;
    }
  });

  browser.runtime.onConnect.addListener((port) => {
    if (port.name !== ASK_PORT) return;
    const job = new AbortController();
    jobs += 1;
    // Chrome puts an idle background to sleep after 30 seconds. A long answer counts as idle, so stir now and then.
    const awake = setInterval(() => void browser.runtime.getPlatformInfo(), 20_000);
    const send = (reply: Reply): void => { if (!job.signal.aborted) port.postMessage(reply); };
    port.onDisconnect.addListener(() => { jobs -= 1; clearInterval(awake); job.abort(); });
    port.onMessage.addListener((raw: unknown) => {
      const task = taskSchema.safeParse(raw);
      if (!task.success) return send({ type: "error", code: "bad_task", message: "That was too much to read at once. Try a smaller part." });
      void loadSettings()
        .then((settings) => ask(settings, toPrompt(task.data), job.signal, (text) => send({ type: "delta", text })))
        .then((text) => send({ type: "done", text }))
        .catch((error: unknown) => send(error instanceof RunnerFailure ? { type: "error", code: error.code, message: error.message } : { type: "error", code: "interrupted", message: "The answer was cut off. Try again." }));
    });
  });
});
