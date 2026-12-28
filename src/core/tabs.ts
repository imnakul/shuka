import { browser } from "wxt/browser";
import { z } from "zod";
import type { PageText, ToPage } from "./messages";

export const ALL_SITES = { origins: ["http://*/*", "https://*/*"] };

export const hostOf = (url: string | undefined): string | undefined => {
  if (url === undefined || !/^https?:/.test(url)) return undefined;
  return new URL(url).hostname;
};

export async function currentTab(): Promise<{ id: number; windowId: number; host: string | undefined } | undefined> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab?.id === undefined ? undefined : { id: tab.id, windowId: tab.windowId, host: hostOf(tab.url) };
}

export const tellPage = (tabId: number, message: ToPage): Promise<unknown> => browser.tabs.sendMessage(tabId, message);

/** Makes sure Shuka is on the page. False where extensions may not go, such as browser pages. */
export async function wakePage(tabId: number): Promise<boolean> {
  try {
    await tellPage(tabId, { type: "ping" });
    return true;
  } catch {
    // Nobody answered, so Shuka is not there yet.
  }
  try {
    await browser.scripting.executeScript({ target: { tabId }, files: ["/shuka.js"] });
    return true;
  } catch {
    return false;
  }
}

const readReplySchema = z.object({ title: z.string(), text: z.string() }).nullable();

/** The text of a page, `off` where the user turned Shuka off, `blocked` where Shuka may not look. */
export async function readTab(tabId: number): Promise<PageText | "off" | "blocked"> {
  if (!(await wakePage(tabId))) return "blocked";
  try {
    return readReplySchema.parse(await tellPage(tabId, { type: "read" })) ?? "off";
  } catch {
    return "blocked";
  }
}
