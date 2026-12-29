import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const EDGE = process.env.SHUKA_BROWSER ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Starts a browser with the extension, driven over a private pipe. `change` edits the extension's files, which are then loaded again. */
export async function openBrowser(extension, change) {
  const profile = mkdtempSync(join(tmpdir(), "shuka-e2e-"));
  // Some browsers download the user's other extensions, whose welcome tabs cover the page being tested. Only those downloads are blocked, as Aside doesn't restart a reloaded extension without a network.
  const alone = "--host-resolver-rules=MAP clients2.googleusercontent.com ~NOTFOUND, MAP clients2.google.com ~NOTFOUND";
  const child = spawn(EDGE, ["--headless=new", "--remote-debugging-pipe", "--enable-unsafe-extension-debugging", `--user-data-dir=${profile}`, "--no-first-run", alone, "--window-size=1200,800", "about:blank"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  const waiting = new Map();
  const listeners = new Set();
  let id = 0;
  let rest = "";
  child.stdio[4].on("data", (chunk) => {
    const parts = (rest + chunk).split("\0");
    rest = parts.pop();
    for (const part of parts) {
      const message = JSON.parse(part);
      const job = waiting.get(message.id);
      if (job) { waiting.delete(message.id); if (message.error) job.reject(new Error(`${job.method}: ${message.error.message}`)); else job.resolve(message.result); }
      else for (const listener of listeners) listener(message);
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject, method });
    child.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
  if (change !== undefined) { await send("Extensions.loadUnpacked", { path: extension }); await wait(500); change(); }
  const { id: extensionId } = await send("Extensions.loadUnpacked", { path: extension });

  const openTab = async (url) => {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const problems = [];
    const contexts = [];
    listeners.add((message) => {
      if (message.sessionId !== sessionId) return;
      if (message.method === "Runtime.executionContextCreated") contexts.push(message.params.context);
      if (message.method === "Runtime.executionContextsCleared") contexts.length = 0;
      if (message.method === "Runtime.exceptionThrown") problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
      if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") problems.push(message.params.args.map((arg) => arg.value ?? arg.description).join(" "));
      if (message.method === "Log.entryAdded" && message.params.entry.level === "error") problems.push(`${message.params.entry.text} ${message.params.entry.url ?? ""}`);
    });
    await Promise.all([call("Runtime.enable"), call("Page.enable"), call("Log.enable")]);
    await call("Page.navigate", { url });
    const run = async (expression, contextId) => {
      const { result, exceptionDetails } = await call("Runtime.evaluate", { expression, contextId, awaitPromise: true, returnByValue: true, userGesture: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    /** Runs in Shuka's own world, where `root` is its closed shadow root. */
    const inShuka = async (expression) => {
      const context = contexts.findLast(({ origin }) => origin === `chrome-extension://${extensionId}`);
      if (context === undefined) return undefined;
      return run(`(() => { const host = document.querySelector("shuka-buddy"); const root = host && chrome.dom.openOrClosedShadowRoot(host); return root ? (${expression}) : undefined; })()`, context.id);
    };
    const until = async (what, check, ms = 5_000) => {
      const end = Date.now() + ms;
      for (;;) {
        const value = await check();
        if (value) return value;
        if (Date.now() > end) throw new Error(`Timed out: ${what}`);
        await wait(40);
      }
    };
    const mouse = (type, x, y, more = {}) => call("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, ...more });
    const click = async (x, y) => { await call("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
    const press = (button, type, x, y) => mouse(type, x, y, { button, buttons: type === "mouseReleased" ? 0 : button === "right" ? 2 : 1 });
    /** Picks something up and moves it there, without letting go. */
    const carry = async (x1, y1, x2, y2, button = "left", steps = 12) => {
      await press(button, "mousePressed", x1, y1);
      for (let step = 1; step <= steps; step += 1) { await press(button, "mouseMoved", x1 + ((x2 - x1) * step) / steps, y1 + ((y2 - y1) * step) / steps); await wait(16); }
    };
    const letGo = (x, y, button = "left") => press(button, "mouseReleased", x, y);
    const drag = async (x1, y1, x2, y2) => {
      await mouse("mousePressed", x1, y1);
      for (let step = 1; step <= 5; step += 1) await mouse("mouseMoved", x1 + ((x2 - x1) * step) / 5, y1 + ((y2 - y1) * step) / 5);
      await mouse("mouseReleased", x2, y2);
    };
    const BUTTON = (name) => `[...root.querySelectorAll("button, label")].find((b) => !b.closest("[inert]") && !b.disabled && (b.getAttribute("aria-label") ?? b.textContent).trim() === ${JSON.stringify(name)})`;
    const center = (find) => `(() => { const b = ${find}; if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`;
    return {
      call, run, inShuka, until, click, drag, carry, letGo, problems, targetId,
      press: async (name) => { const [x, y] = await until(`button ${name}`, () => inShuka(center(BUTTON(name)))); await wait(190); const [nx, ny] = (await inShuka(center(BUTTON(name)))) ?? [x, y]; await click(nx, ny); },
      sees: (text, ms) => until(`text "${text}"`, () => inShuka(`root.textContent.includes(${JSON.stringify(text)})`), ms),
      gone: (selector) => until(`${selector} gone`, () => inShuka(`!root.querySelector(${JSON.stringify(selector)})`)),
      key: async (key, more = {}) => { await call("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, ...more }); await call("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, ...more }); },
      type: (text) => call("Input.insertText", { text }),
      shot: async (path) => { const { data } = await call("Page.captureScreenshot", path.endsWith(".jpg") ? { format: "jpeg", quality: 88 } : { format: "png" }); (await import("node:fs")).writeFileSync(path, Buffer.from(data, "base64")); },
    };
  };
  const close = async () => {
    await send("Browser.close").catch(() => undefined);
    await new Promise((done) => (child.exitCode === null ? child.once("exit", done) : done()));
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows may still hold a file. */ }
  };
  return { extensionId, openTab, close, send, listeners };
}
