// Draws the README pictures from the real extension: npm run build && npm run pictures
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openBrowser, wait } from "../e2e/browser.mjs";
import { startFakeRunner, startSite, TOKEN } from "../e2e/fake-runner.mjs";

const root = join(import.meta.dirname, "..");
const out = (name) => join(root, "docs/images", name);
const uri = (type, path) => `data:${type};base64,${readFileSync(join(root, path), "base64")}`;
const bird = readFileSync(join(root, "src/ui/shuka-art.tsx"), "utf8").match(/"front": \(\s*<>([\s\S]*?)<\/>/)[1]
  .replaceAll("className", "class").replaceAll("strokeWidth", "stroke-width").replaceAll("strokeLinecap", "stroke-linecap");
const hero = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Q;src:url(${uri("font/woff2", "public/fonts/quicksand-latin-wght-normal.woff2")});font-weight:300 700}
@font-face{font-family:J;src:url(${uri("font/woff2", "public/fonts/plus-jakarta-sans-latin-wght-normal.woff2")});font-weight:200 800}
*{margin:0;box-sizing:border-box}body{width:1280px;height:640px;overflow:hidden;position:relative;background:#f4f5dc;color:#19392e;text-align:center;padding-top:56px}
img{position:absolute;left:0;bottom:-70px;width:1280px;height:460px;object-fit:cover;object-position:bottom}
h1{position:relative;font:700 92px/1 Q;letter-spacing:-.045em}p{position:relative;font:500 28px/1.4 J;color:#2f5344;margin-top:14px}
svg{position:absolute;left:480px;bottom:48px;width:320px;height:320px;overflow:visible}.shuka-eyelid{opacity:0}</style>
${["far", "mid", "near"].map((layer) => `<img src="${uri("image/svg+xml", `scripts/scene/${layer}.svg`)}">`).join("")}
<h1>Shuka</h1><p>Your sakha on every page.</p><svg viewBox="0 0 128 128">${bird}</svg>`;

// As in e2e/run.mjs: a copy that already has every site, because the browser's own question can't be clicked here.
const copy = mkdtempSync(join(tmpdir(), "shuka-pictures-"));
cpSync(join(root, ".output/chrome-mv3"), copy, { recursive: true });
const manifest = JSON.parse(readFileSync(join(copy, "manifest.json"), "utf8"));
manifest.host_permissions.push(...manifest.optional_host_permissions);
delete manifest.optional_host_permissions;
writeFileSync(join(copy, "manifest.json"), JSON.stringify(manifest));

const runner = await startFakeRunner();
const site = await startSite();
const browser = await openBrowser(copy);
const size = (tab, width, height, deviceScaleFactor) => tab.call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
try {
  const cover = await browser.openTab(`data:text/html;base64,${Buffer.from(hero).toString("base64")}`);
  await size(cover, 1280, 640, 1);
  await cover.run("document.fonts.ready.then(() => true)");
  await wait(300);
  await cover.shot(out("hero.png"));

  runner.state.allowed = `chrome-extension://${browser.extensionId}`;
  const options = await browser.openTab(`${runner.state.allowed}/options.html`);
  await options.until("the settings", () => options.run(`document.querySelectorAll("form input").length > 1`));
  await options.run(`(() => { const [t, p] = document.querySelectorAll("form input"); t.value = "${TOKEN}"; p.value = ${runner.port}; document.querySelector("form").requestSubmit(); })()`);
  await options.until("the connection", () => options.run(`document.body.innerText.includes("Your AI is connected")`));

  const tab = await browser.openTab(site.url);
  await size(tab, 760, 600, 2);
  await tab.run(`document.head.append(Object.assign(document.createElement("style"), { textContent: ".cookie-banner,.promo{display:none}html{scrollbar-width:none}main{margin:44px 48px}textarea{padding:12px;border:1px solid #bbb;border-radius:8px;height:72px}" }))`);
  await tab.until("Shuka", () => tab.inShuka(`!!root.querySelector("[data-mood=calm]")`));
  const select = async (id, right) => {
    await tab.run("getSelection().removeAllRanges()"); // A drag that starts on selected text would move it.
    await wait(400);
    const [left, top, bottom] = await tab.run(`(() => { const r = document.getElementById("${id}").getBoundingClientRect(); return [r.left, r.top, r.bottom]; })()`);
    if (id === "draft") await tab.drag(left + 14, top + 22, left + right, top + 22); else await tab.drag(left + 2, top + 10, left + right, bottom - 10);
  };
  const shot = async (name) => { await wait(500); await tab.shot(out(name)); };

  await select("one", 640);
  await tab.press("Simplify");
  await tab.sees("Simplified for you");
  await shot("simplify.png");
  await tab.press("Undo");
  await select("one", 640);
  await tab.press("Explain");
  await tab.sees("whole planet comfortable");
  await shot("explain.png");
  await tab.press("Close");
  await tab.gone("[role=dialog]");
  await select("draft", 430);
  await tab.press("Casual");
  await tab.sees("get a minute?");
  await shot("draft.png");
  await tab.press("Close");
  await tab.gone("[role=dialog]");
  await tab.run("document.activeElement.blur(); getSelection().removeAllRanges()");
  await tab.press("Shuka");
  await tab.press("Ask or change this page");
  await tab.until("the question box", () => tab.inShuka(`root.activeElement?.tagName === "TEXTAREA"`));
  await tab.type("Make the title green");
  await tab.key("Enter", { text: "\r", windowsVirtualKeyCode: 13 });
  await tab.sees("I made the title green.");
  await shot("change.png");
} finally {
  await browser.close();
  runner.close();
  site.close();
  rmSync(copy, { recursive: true, force: true });
}
