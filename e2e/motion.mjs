// Films the movement at a tenth of its speed, so each frame can be looked at: npm run build && npm run e2e:motion
import { mkdirSync, rmSync, cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openBrowser, wait } from "./browser.mjs";
import { startFakeRunner, startSite, TOKEN } from "./fake-runner.mjs";

const OUT = join(import.meta.dirname, "shots", "motion");
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const copy = mkdtempSync(join(tmpdir(), "shuka-build-"));
cpSync(join(import.meta.dirname, "../.output/chrome-mv3"), copy, { recursive: true });
const manifest = JSON.parse(readFileSync(join(copy, "manifest.json"), "utf8"));
manifest.host_permissions.push(...manifest.optional_host_permissions);
delete manifest.optional_host_permissions;
writeFileSync(join(copy, "manifest.json"), JSON.stringify(manifest));
const runner = await startFakeRunner();
const site = await startSite();
const browser = await openBrowser(copy);
runner.state.allowed = `chrome-extension://${browser.extensionId}`;
const options = await browser.openTab(`chrome-extension://${browser.extensionId}/options.html`);
await options.until("settings", () => options.run(`!!document.querySelector("form")`));
await options.run(`(() => { const [t, p] = document.querySelectorAll("form input"); t.value = "${TOKEN}"; p.value = ${runner.port}; document.querySelector("form").requestSubmit(); })()`);
await wait(500);

const film = async (tab, name, clip, frames, gap) => {
  const files = [];
  const begin = Date.now();
  for (let i = 0; i < frames; i += 1) {
    const { data } = await tab.call("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } });
    const file = join(OUT, `${name}-${i}.png`);
    writeFileSync(file, Buffer.from(data, "base64"));
    files.push(file);
    await wait(Math.max(0, begin + (i + 1) * gap - Date.now()));
  }
  const inputs = files.flatMap((file) => ["-i", file]);
  execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", `${files.map((_, i) => `[${i}]`).join("")}hstack=inputs=${files.length}`, join(OUT, `${name}.png`)]);
  files.forEach((file) => rmSync(file));
};
const slow = async (tab, rate) => { await tab.call("Animation.enable"); await tab.call("Animation.setPlaybackRate", { playbackRate: rate }); };

await options.run(`[...document.querySelectorAll("select")].at(-1).scrollIntoView({ block: "center" })`);
const [sx, sy, sw, scrolled] = await options.run(`(() => { const r = [...document.querySelectorAll("select")].at(-1).getBoundingClientRect(); return [r.x, r.y, r.width, scrollY]; })()`);
await slow(options, 0.1);
await options.click(sx + 60, sy + 20);
await film(options, "dropdown-open", { x: sx - 20, y: sy + scrolled - 370, width: sw + 40, height: 430 }, 6, 280);

const tab = await browser.openTab("about:blank");
await slow(tab, 0.1);
await tab.call("Page.navigate", { url: site.url });
await tab.until("take-off", () => tab.inShuka(`!!root.querySelector("[data-mood=flying]")`));
await film(tab, "arrival", { x: 940, y: 240, width: 260, height: 470 }, 9, 1_150);
await tab.until("landing", () => tab.inShuka(`!!root.querySelector("[data-mood=calm]")`), 15_000);
await wait(3_000);
{
  const at = await tab.inShuka(`(() => { const r = root.querySelector("button").getBoundingClientRect(); return [r.x + 32, r.y + 32]; })()`);
  const page = { x: 0, y: 0, width: 1200, height: 750 };
  await tab.carry(...at, 620, 330);
  await film(tab, "held", { x: 540, y: 250, width: 160, height: 160 }, 6, 60);
  await tab.letGo(620, 330);
  await film(tab, "flight", page, 6, 1_100);
  await tab.until("landing", () => tab.inShuka(`!!root.querySelector("[data-mood=calm]")`), 15_000);
  await wait(3_000);
}
const corner = { x: 720, y: 280, width: 440, height: 430 };
const [x, y] = await tab.inShuka(`(() => { const r = root.querySelector("button").getBoundingClientRect(); return [r.x + 32, r.y + 32]; })()`);
await tab.click(x, y);
await film(tab, "menu-open", corner, 6, 280);
await wait(600);
// The panel leaves after a set time, so this one runs at full speed and is measured instead of filmed.
await slow(tab, 1);
void tab.click(300, 500);
const fade = await tab.inShuka(`new Promise((done) => { const seen = []; const look = () => { const s = root.querySelector("section"); if (!s) return done(seen.join(" ")); const c = getComputedStyle(s); seen.push(Number(c.opacity).toFixed(2)); requestAnimationFrame(look); }; look(); })`);
console.log("menu leaving, opacity per frame:", fade);
await wait(300);
const near = { x: x - 60, y: y - 60, width: 110, height: 110 };
await tab.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: x - 150, y });
await wait(300);
void tab.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + 36, y });
await film(tab, "turn", near, 6, 55);
await tab.click(x, y);
await wait(300);
await tab.press("Summarize page");
await tab.sees("Reading this page");
await film(tab, "thinking", corner, 2, 100);
await tab.sees("Warm water");
await film(tab, "talking", corner, 5, 110);

await tab.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await tab.press("Close");
await wait(300);
await slow(tab, 0.1);
await tab.click(x, y);
await film(tab, "reduced", corner, 4, 350);

await browser.close();
runner.close();
site.close();
rmSync(copy, { recursive: true, force: true });
process.exit(0);
