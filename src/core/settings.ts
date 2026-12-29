import { z } from "zod";
import { browser } from "wxt/browser";
import { CORNERS } from "./messages";

export const LANGUAGES = ["English", "Hindi", "Spanish", "French", "German", "Portuguese", "Arabic", "Japanese"] as const;

/** What the user chose for one AI. Empty means its usual one. */
const pickSchema = z.object({ model: z.string().default(""), effort: z.string().default("") });
export type Choice = z.infer<typeof pickSchema>;

export const settingsSchema = z.object({
  token: z.string().default(""),
  port: z.number().int().min(1).max(65535).default(4777),
  /** `default` lets hari-runner choose. */
  provider: z.string().default("default"),
  /** The model and effort for each AI, so switching back brings them along. */
  picks: z.record(z.string(), pickSchema).default({}),
  /** It worked at least once, so an answer that stays away means "off", not "not set up". */
  connected: z.boolean().default(false),
  /** What hari-runner last said about starting with the computer. Missing when it can't do that. */
  startup: z.boolean().optional(),
  offSites: z.array(z.string()).default([]),
  showShuka: z.boolean().default(true),
  corner: z.enum(CORNERS).default("bottom-right"),
  selectionBar: z.boolean().default(true),
  reduceMotion: z.boolean().default(false),
  language: z.enum(LANGUAGES).default("English"),
});
export type Settings = z.infer<typeof settingsSchema>;

/** The model and effort to ask with. hari-runner's own choice of AI has neither. */
export function pickOf({ provider, picks }: Pick<Settings, "provider" | "picks">): Choice {
  return (provider === "default" ? undefined : picks[provider]) ?? { model: "", effort: "" };
}

/** What a web page's copy of Shuka may know. Never the token. */
export type PagePrefs = Pick<Settings, "showShuka" | "corner" | "selectionBar" | "reduceMotion"> & { language: string; off: boolean };

export const prefsFor = (settings: Settings, host: string | undefined): PagePrefs => ({
  showShuka: settings.showShuka,
  corner: settings.corner,
  selectionBar: settings.selectionBar,
  reduceMotion: settings.reduceMotion,
  language: settings.language,
  off: host !== undefined && settings.offSites.includes(host),
});

const KEY = "settings";

/** Damaged or older stored values fall back to defaults field by field, so one bad value never loses the token. */
export function parseSettings(raw: unknown): Settings {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const good = Object.entries(settingsSchema.shape).filter(([key, field]) => key in source && field.safeParse(source[key]).success);
  return settingsSchema.parse(Object.fromEntries(good.map(([key]) => [key, source[key]])));
}

export async function loadSettings(): Promise<Settings> {
  return parseSettings((await browser.storage.local.get(KEY))[KEY]);
}

/** One save at a time across all of Shuka's pages, so two at once don't undo each other. */
export function saveSettings(change: Partial<Settings>): Promise<Settings> {
  return navigator.locks.request(KEY, async () => {
    const next = settingsSchema.parse({ ...(await loadSettings()), ...change });
    await browser.storage.local.set({ [KEY]: next });
    return next;
  });
}

export function onSettings(listener: (settings: Settings) => void): () => void {
  const handle = (changes: Record<string, { newValue?: unknown }>, area: string): void => {
    if (area === "local" && changes[KEY]) listener(parseSettings(changes[KEY].newValue));
  };
  browser.storage.onChanged.addListener(handle);
  return () => browser.storage.onChanged.removeListener(handle);
}
