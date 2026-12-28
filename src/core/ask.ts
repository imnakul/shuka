import { browser } from "wxt/browser";
import { replySchema, type Task } from "./messages";
import { RunnerFailure } from "./runner";

export const ASK_PORT = "ask";

/** Asks the AI through the background, which alone holds the token. Aborting stops the AI's work too. */
export function askAi(task: Task, signal: AbortSignal, onText: (soFar: string) => void = () => undefined): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    let port: ReturnType<typeof browser.runtime.connect>;
    try {
      port = browser.runtime.connect({ name: ASK_PORT });
    } catch {
      // The extension was updated or reloaded under an open page.
      return reject(new RunnerFailure("reloaded", "Shuka was updated. Reload this page to keep going."));
    }
    let text = "";
    const stop = (): void => { port.disconnect(); reject(signal.reason); };
    const finish = (settle: () => void): void => {
      signal.removeEventListener("abort", stop);
      port.disconnect();
      settle();
    };
    signal.addEventListener("abort", stop, { once: true });
    port.onDisconnect.addListener(() => finish(() => reject(new RunnerFailure("interrupted", "The answer was cut off. Try again."))));
    port.onMessage.addListener((raw: unknown) => {
      const reply = replySchema.safeParse(raw);
      if (!reply.success) return;
      if (reply.data.type === "delta") onText((text += reply.data.text));
      else if (reply.data.type === "done") { const answer = reply.data.text; finish(() => resolve(answer)); }
      else { const { code, message } = reply.data; finish(() => reject(new RunnerFailure(code, message))); }
    });
    port.postMessage(task);
  });
}
