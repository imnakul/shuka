import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import { helloSchema, toPageSchema, type PageAction, type ToBackground } from "../core/messages";
import { readPage } from "../core/page";
import { onSettings, prefsFor, type PagePrefs } from "../core/settings";
import { App } from "./App";
import { addFonts } from "./fonts";
import { pageStyles } from "./styles";

const TAG = "shuka-buddy";
const alive = globalThis as { shukaIsHere?: boolean };

/** `home` is Shuka's own settings page: same bird, without the actions meant for websites. */
export function startOnPage({ home = false } = {}): void {
  if (alive.shukaIsHere === true || !(document.documentElement instanceof HTMLHtmlElement)) return;
  alive.shukaIsHere = true;

  let prefs: PagePrefs | undefined;
  let run: ((action: PageAction, byKeyboard: boolean) => void) | undefined;
  let waiting: [PageAction, boolean] | undefined;
  let draw = (): void => undefined;

  if (home) onSettings((settings) => { prefs = prefsFor(settings, undefined); draw(); });
  // Shuka's own page never answers for its content, as it holds the token.
  else browser.runtime.onMessage.addListener((raw: unknown, _sender, respond: (reply: unknown) => void) => {
    const message = toPageSchema.safeParse(raw);
    if (!message.success) return;
    switch (message.data.type) {
      case "ping":
        respond(true);
        return;
      case "read":
        void ready.then(() => respond(prefs?.off === true ? null : readPage()));
        return true;
      case "prefs":
        prefs = { ...message.data.prefs, off: message.data.offSites.includes(location.hostname) };
        draw();
        return;
      case "do": {
        const { action, byKeyboard } = message.data;
        if (run === undefined) waiting = [action, byKeyboard];
        else run(action, byKeyboard);
        respond(true);
        return;
      }
    }
  });

  const start = async (): Promise<void> => {
    const hello = helloSchema.parse(await browser.runtime.sendMessage({ type: "hello" } satisfies ToBackground));
    prefs = hello.prefs;
    // A copy left behind by an older version can no longer do anything.
    document.querySelectorAll(TAG).forEach((old) => old.remove());

    const host = document.createElement(TAG);
    host.style.cssText = "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647";
    // Closed, so the page's own scripts cannot read answers or what the user types to Shuka.
    const shadow = host.attachShadow({ mode: "closed" });
    shadow.adoptedStyleSheets = [pageStyles()];
    const box = document.createElement("div");
    shadow.append(box);
    // Typing to Shuka must not trigger the page's own keyboard shortcuts.
    for (const type of ["keydown", "keyup", "keypress", "input", "beforeinput", "paste", "copy", "cut"]) host.addEventListener(type, (event) => event.stopPropagation());
    document.documentElement.append(host);

    const root = createRoot(box);
    const onReady = (act: typeof run): void => {
      run = act;
      if (waiting !== undefined && act !== undefined) act(...waiting);
      waiting = undefined;
    };
    draw = () => {
      if (prefs === undefined) return;
      box.toggleAttribute("data-calm", prefs.reduceMotion);
      root.render(<App host={host} prefs={prefs} arrive={hello.arrive} onReady={onReady} home={home} />);
    };
    draw();
    // The settings page has the fonts already.
    if (!home) requestIdleCallback(() => void addFonts().catch(() => undefined), { timeout: 1_000 });
  };
  // Without an answer the extension was removed or updated: leave the page alone.
  const ready = start().catch(() => undefined);
}
