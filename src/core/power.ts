import { browser } from "wxt/browser";
import { z } from "zod";
import { RunnerFailure } from "./runner";

/** The small program hari-runner registers with the browser. It can only start hari-runner. */
const STARTER = "io.github.imnakul.hari_runner";
const PERMISSION = { permissions: ["nativeMessaging" as const] };
const RESUME = "turn-on";
const answerSchema = z.object({ ok: z.boolean(), message: z.string().optional() });

/** Starts hari-runner without a window. Call it from a click: the first time, the browser asks the user. */
export async function startRunner(): Promise<void> {
  const allowed = (await browser.permissions.contains(PERMISSION)) || (await browser.permissions.request(PERMISSION).catch(() => false));
  if (!allowed) throw new RunnerFailure("declined", "The browser didn't allow it.");
  // A page that was open before the user agreed doesn't get the new ability. Open it again and carry on there.
  if (typeof browser.runtime.sendNativeMessage !== "function") {
    await browser.storage.session.set({ [RESUME]: true });
    location.reload();
    return new Promise(() => undefined);
  }
  let answer: unknown;
  try {
    answer = await browser.runtime.sendNativeMessage(STARTER, {});
  } catch {
    throw new RunnerFailure("no_starter", "hari-runner's starter isn't set up in this browser.");
  }
  const parsed = answerSchema.safeParse(answer);
  if (!parsed.success || !parsed.data.ok) throw new RunnerFailure("start_failed", parsed.data?.message ?? "hari-runner didn't start.");
}

/** Whether the page opened again in the middle of turning hari-runner on. True only once. */
export async function shouldResume(): Promise<boolean> {
  const { [RESUME]: resume } = await browser.storage.session.get(RESUME);
  if (resume !== true) return false;
  await browser.storage.session.remove(RESUME);
  return true;
}
