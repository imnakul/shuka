// Uses the built extension in a real browser: npm run build && npm run e2e
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openBrowser, wait } from "./browser.mjs";
import { startFakeRunner, startSite, TOKEN } from "./fake-runner.mjs";

const SHOTS = join(import.meta.dirname, "shots");
// The films in shots/motion belong to motion.mjs, which may be running at the same time.
if (existsSync(SHOTS)) readdirSync(SHOTS).filter((name) => name.endsWith(".png")).forEach((name) => rmSync(join(SHOTS, name)));
mkdirSync(SHOTS, { recursive: true });
const shot = (tab, name) => tab.shot(join(SHOTS, `${name}.png`));

// The browser's own permission question cannot be clicked from a test, so the test copy already has every site.
const copy = mkdtempSync(join(tmpdir(), "shuka-build-"));
cpSync(join(import.meta.dirname, "../.output/chrome-mv3"), copy, { recursive: true });
const manifest = JSON.parse(readFileSync(join(copy, "manifest.json"), "utf8"));
manifest.host_permissions.push(...manifest.optional_host_permissions);
delete manifest.optional_host_permissions;

// Loaded once with the starter permission built in, the browser remembers it was allowed. See openBrowser.
const granted = { ...manifest, permissions: [...manifest.permissions, ...manifest.optional_permissions] };
delete granted.optional_permissions;
writeFileSync(join(copy, "manifest.json"), JSON.stringify(granted));

const runner = await startFakeRunner();
const site = await startSite();
const browser = await openBrowser(copy, () => writeFileSync(join(copy, "manifest.json"), JSON.stringify(manifest)));
const own = (page) => `chrome-extension://${browser.extensionId}/${page}.html`;
let failed = 0;
const step = async (name, run) => {
  try { await run(); console.log(`ok    ${name}`); } catch (error) { failed += 1; console.log(`FAIL  ${name}\n      ${error.message}`); await shot(tab ?? options, `fail-${failed}`).catch(() => undefined); }
};

const options = await browser.openTab(own("options"));
let tab;
const text = (page, words) => page.until(`"${words}"`, () => page.run(`document.body?.innerText.includes(${JSON.stringify(words)})`));

await step("settings: offers the whole setup as one command", async () => {
  await text(options, "Copy setup command");
  await options.run(`navigator.clipboard.writeText = async (words) => { window.copiedWords = words; }; [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Copy setup command")).click()`);
  await options.until("the command", () => options.run(`window.copiedWords?.startsWith("node -e ") && window.copiedWords.includes(location.origin)`));
  await wait(250);
  for (const width of [320, 900]) {
    await options.call("Emulation.setDeviceMetricsOverride", { width, height: 1250, deviceScaleFactor: 1, mobile: false });
    assert.ok(await options.run("document.documentElement.scrollWidth <= innerWidth"), `too wide at ${width}`);
    await wait(100);
    await shot(options, width === 320 ? "narrow-setup" : "setup-command");
  }
  await options.call("Emulation.clearDeviceMetricsOverride");
});
await step("settings: explains a missing permission and a wrong token, then connects", async () => {
  await text(options, "Connect your AI");
  await options.run(`(() => { const [t, p] = document.querySelectorAll("form input"); t.value = "wrong"; p.value = ${runner.port}; document.querySelector("form").requestSubmit(); })()`);
  await text(options, "hari-runner doesn't know Shuka yet");
  runner.state.allowed = `chrome-extension://${browser.extensionId}`;
  const submit = (token) => options.run(`(() => { document.querySelector("form input").value = "${token}"; document.querySelector("form").requestSubmit(); })()`);
  await submit("wrong");
  await text(options, "The token doesn't match");
  await submit(TOKEN);
  await text(options, "Your AI is connected");
  await options.until("the steps to go", () => options.run(`!document.body.innerText.includes("Copy setup command")`));
  await shot(options, "settings");
});

await step("settings: the same living Shuka, on a large monitor", async () => {
  const [width, height] = [2218, 1325];
  await options.call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await options.run("scrollTo(0, 0)");
  const calm = () => options.until("landing", () => options.inShuka(`!!root.querySelector("button [data-mood=calm]")`));
  const spot = () => options.inShuka(`(() => { const r = root.querySelector("button").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  await calm();
  await wait(300);
  await options.carry(...(await spot()), 700, 500, "right");
  await options.until("flapping", () => options.inShuka(`!!root.querySelector("button [data-mood=flying]")`));
  await shot(options, "settings-carried");
  await options.letGo(700, 500, "right");
  await calm();
  await wait(350);
  const rest = await spot();
  assert.ok(Math.hypot(rest[0] - 48, rest[1] - 48) < 4, `rests at ${rest}`);
  await text(options, "Top left");
  assert.equal(await options.run(`[...document.querySelectorAll("select")].find((s) => s.value.includes("-")).value`), "top-left");
  await options.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: width - 40, y: height - 40 });
  await wait(550);
  const [pose, x] = await options.inShuka(`(() => { const s = root.querySelector("button .shuka"); return [s.dataset.pose, new DOMMatrix(getComputedStyle(s.querySelector(".shuka-pupil")).transform).m41]; })()`);
  assert.equal(pose, "right");
  assert.ok(Math.abs(x) > 1, `pupils: ${x}`);
  await options.press("Shuka");
  await options.sees("On a website, I can");
  assert.equal(await options.inShuka(`root.textContent.includes("Turn off on this site")`), false);
  await wait(250);
  await shot(options, "settings-shuka");
  await options.press("Close Shuka's menu");
  await options.gone("section");
  await options.carry(...(await spot()), width - 300, height - 300);
  await options.letGo(width - 300, height - 300);
  await calm();
  await wait(350);
  await options.call("Emulation.clearDeviceMetricsOverride");
});

tab = await browser.openTab(site.url);
await step("arrives once, by flying", async () => {
  await tab.until("Shuka", () => tab.inShuka(`!!root.querySelector("[data-mood=flying]")`));
  await tab.until("landing", () => tab.inShuka(`!!root.querySelector("[data-mood=calm]")`));
  await wait(400);
  await shot(tab, "arrived");
});
await step("carried with either button, it flies to the nearest corner and stays there", async () => {
  const [width, height] = await tab.run("[document.documentElement.clientWidth, innerHeight]");
  const spot = () => tab.inShuka(`(() => { const r = root.querySelector("button").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  const mood = (name) => tab.until(name, () => tab.inShuka(`!!root.querySelector("button [data-mood=${name}]")`));
  await tab.run(`window.menus = 0; addEventListener("contextmenu", () => { menus += 1; })`);
  await wait(300);
  const middle = { x: width / 2, y: height / 2 };
  for (const [name, dx, dy, cx, cy] of [["top-left", -90, -90, 48, 48], ["top-right", 90, -90, width - 48, 48], ["bottom-left", -90, 90, 48, height - 48], ["bottom-right", 90, 90, width - 48, height - 48]]) {
    const to = { x: middle.x + dx, y: middle.y + dy };
    const button = name.startsWith("top") ? "left" : "right";
    await tab.carry(...(await spot()), to.x, to.y, button);
    await wait(250);
    await mood("flying");
    const held = await spot();
    assert.ok(Math.hypot(held[0] - to.x, held[1] - to.y) < 6, `${name}: held at ${held}, pointer at ${to.x},${to.y}`);
    if (name === "top-left") await shot(tab, "carried");
    await tab.letGo(to.x, to.y, button);
    await mood("calm");
    await wait(350);
    assert.equal(await tab.inShuka(`!!root.querySelector("section")`), false, `${name}: letting go opened the menu`);
    const rest = await spot();
    assert.ok(Math.hypot(rest[0] - cx, rest[1] - cy) < 4, `${name}: rests at ${rest}`);
    await tab.press("Shuka");
    await tab.sees("Summarize page");
    await wait(250);
    await shot(tab, `corner-${name}`);
    const [l, t, r, b] = await tab.inShuka(`(() => { const r = root.querySelector("section").getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`);
    assert.ok(l >= 0 && t >= 0 && r <= width && b <= height, `${name}: menu at ${[l, t, r, b]}`);
    if (name === "bottom-left") assert.equal(await options.run(`chrome.storage.local.get(null).then((all) => JSON.stringify(all).match(/"corner":"([^"]+)/)?.[1])`), "bottom-left");
    await tab.press("Close Shuka's menu");
    await tab.gone("section");
  }
  assert.equal(await tab.run("menus"), 0, "the page's own right-click menu opened");
  await tab.carry(...(await spot()), middle.x - 60, middle.y);
  await tab.letGo(middle.x - 60, middle.y);
  await wait(150);
  const caught = await spot();
  await tab.carry(...caught, middle.x + 200, middle.y + 150);
  await wait(100);
  await tab.letGo(middle.x + 200, middle.y + 150);
  await mood("calm");
  await wait(350);
  assert.ok((await spot())[0] > width - 60, "caught on the way, it still lands in a corner");
});
await step("the eyes follow the pointer across the whole page", async () => {
  const [width, height] = await tab.run("[document.documentElement.clientWidth, innerHeight]");
  const look = async (x, y) => {
    await tab.call("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await wait(550);
    return tab.inShuka(`(() => { const s = root.querySelector("button .shuka"); const m = new DOMMatrix(getComputedStyle(s.querySelector(".shuka-pupil")).transform); return [s.dataset.pose, m.m41, m.m42]; })()`);
  };
  const [far, farX] = await look(20, height - 60);
  assert.equal(far, "left");
  assert.ok(farX > 1.5, `mirrored pupils: ${farX}`);
  await shot(tab, "eyes-left");
  const [up, , upY] = await look(width - 48, 20);
  assert.equal(up, "front");
  assert.ok(upY < -1.5, `pupils up: ${upY}`);
  await shot(tab, "eyes-up");
});
const box = (id) => tab.run(`(() => { const r = document.getElementById("${id}").getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`);
const selectParagraph = async (id) => { const [left, top, , bottom] = await box(id); await tab.drag(left + 2, top + 10, left + 380, bottom - 10); };

await step("keeps the page's styles and security rules out", async () => {
  await selectParagraph("one");
  const look = await tab.until("the bar", () => tab.inShuka(`(() => { const b = [...root.querySelectorAll("button")].find((b) => b.textContent === "Simplify"); if (!b) return null; const s = getComputedStyle(b); return [s.backgroundColor, s.fontSize, s.fontFamily.split(",")[0]]; })()`));
  assert.deepEqual(look, ["rgb(25, 57, 46)", "14px", '"Shuka Display"']);
  assert.ok(await tab.run(`[...document.fonts].filter((f) => f.family.includes("Shuka")).length === 4`), "fonts are missing");
  await wait(200);
  await shot(tab, "bar");
});
await step("simplifies in place and brings the original back", async () => {
  await tab.press("Simplify");
  await tab.sees("Making it simpler");
  await wait(200);
  await shot(tab, "simplifying");
  await tab.sees("Simplified for you");
  await wait(250);
  await shot(tab, "simplified");
  assert.match(await tab.run(`document.querySelector("article").innerText`), /pipes of a house/);
  await tab.press("Undo");
  assert.deepEqual(await tab.run(`[document.querySelectorAll("[data-shuka-changed]").length, document.getElementById("one").getAttribute("style")]`), [0, null]);
});
await step("explains, and gives an example", async () => {
  await selectParagraph("two");
  await tab.press("Explain");
  await tab.sees("Warm water from the equator");
  await wait(300);
  await shot(tab, "explain");
  await tab.press("Give an example");
  await tab.until("a second question", () => runner.state.asked.at(-1).messages.length === 4);
  await tab.sees("Warm water");
  await tab.press("Close");
  await tab.gone("[role=dialog]");
});
await step("rewrites a draft only when asked, and undoes", async () => {
  const [left, top] = await box("draft");
  await tab.drag(left + 4, top + 14, left + 420, top + 14);
  await tab.press("Casual");
  await tab.sees("Hey! Could you send");
  assert.match(await tab.run(`document.getElementById("draft").value`), /earliest convenience/);
  await wait(300);
  await shot(tab, "rewrite");
  await tab.press("Shorter");
  await tab.until("the new tone", () => runner.state.asked.at(-1).messages[0].content.includes("as short as"));
  await tab.press("Replace draft");
  await tab.sees("Draft replaced");
  assert.match(await tab.run(`document.getElementById("draft").value`), /^Hey! Could/);
  await tab.press("Undo");
  await tab.until("the old draft", () => tab.run(`document.getElementById("draft").value === "Please send the report at your earliest convenience."`));
});
await step("changes the page from words, and keeps typing away from the site", async () => {
  await tab.run(`document.activeElement.blur(); keys.length = 0`);
  await tab.press("Shuka");
  await wait(250);
  await shot(tab, "menu");
  await tab.press("Ask or change this page");
  await tab.until("focus", () => tab.inShuka(`root.activeElement?.tagName === "TEXTAREA"`));
  await tab.key("a", { text: "a" });
  await tab.type(" green title");
  await tab.key("Enter", { text: "\r", windowsVirtualKeyCode: 13 });
  await tab.sees("I made the title green.");
  await wait(300);
  await shot(tab, "changed");
  assert.equal(await tab.run(`getComputedStyle(document.querySelector("h1")).color`), "rgb(80, 131, 92)");
  assert.deepEqual(await tab.run("keys"), []);
  await tab.press("Undo");
  assert.equal(await tab.run(`document.querySelector("h1").getAttribute("style")`), null);
  await tab.key("Escape", { windowsVirtualKeyCode: 27 });
  await tab.gone("[role=dialog]");
});
await step("hides distractions without AI", async () => {
  const before = runner.state.asked.length;
  await tab.press("Shuka");
  await tab.press("Hide distractions");
  await tab.sees("Hid 2 distractions");
  assert.equal(await tab.run(`getComputedStyle(document.querySelector(".cookie-banner")).display`), "none");
  assert.equal(runner.state.asked.length, before);
  await tab.press("Undo");
});
await step("closing a panel stops the AI's work", async () => {
  runner.state.delay = 4_000;
  const before = runner.state.cancelled;
  await tab.press("Shuka");
  await tab.press("Summarize page");
  await tab.sees("Reading this page");
  await wait(250);
  await tab.press("Stop");
  await tab.until("the cancel", () => runner.state.cancelled === before + 1);
  runner.state.delay = 350;
});
await step("says when the plan's limit is reached, and tries again", async () => {
  runner.state.mode = "limit";
  await tab.press("Shuka");
  await tab.press("Summarize page");
  await tab.sees("reached its limit");
  await wait(250);
  await shot(tab, "limit");
  runner.state.mode = "ok";
  await tab.press("Try again");
  await tab.sees("Warm water");
  await tab.press("Close");
});
await step("keeps the words that arrived when an answer breaks off", async () => {
  runner.state.mode = "cut";
  await tab.press("Shuka");
  await tab.press("Summarize page");
  await tab.sees("Try again");
  await tab.sees("Warm water from the equator");
  await wait(250);
  await shot(tab, "cut-off");
  runner.state.mode = "ok";
  await tab.press("Try again");
  await tab.sees("whole planet comfortable");
  await tab.press("Close");
  await tab.gone("[role=dialog]");
});
await step("never sends form text with a page, and never shows the page the token", async () => {
  const summary = runner.state.asked.find(({ messages }) => messages[0].content.includes("Summarize this page"));
  assert.doesNotMatch(JSON.stringify(summary), /earliest convenience/);
  assert.equal(await tab.run(`document.documentElement.outerHTML.includes("${TOKEN}") || document.querySelector("shuka-buddy").shadowRoot !== null`), false);
});

await step("works by keyboard, and gives the focus back", async () => {
  const focused = `(root.activeElement?.getAttribute("aria-label") ?? root.activeElement?.textContent)`;
  await tab.inShuka(`root.querySelector("button").focus()`);
  await tab.key("Enter", { text: "\r", windowsVirtualKeyCode: 13 });
  await tab.sees("Ask or change this page");
  assert.equal(await tab.inShuka(`root.querySelector("section").hasAttribute("data-instant")`), true);
  await tab.key("Tab", { windowsVirtualKeyCode: 9 });
  await tab.until("focus in the menu", () => tab.inShuka(`${focused} === "Ask or change this page"`));
  await tab.key("Escape", { windowsVirtualKeyCode: 27 });
  await tab.gone("section");
  assert.equal(await tab.inShuka(focused), "Shuka");
});
await step("fits a narrow window", async () => {
  await tab.call("Emulation.setDeviceMetricsOverride", { width: 320, height: 560, deviceScaleFactor: 1, mobile: false });
  await tab.press("Shuka");
  await wait(250);
  await shot(tab, "narrow-menu");
  await tab.press("Summarize page");
  await tab.sees("Warm water");
  await wait(250);
  const [left, top, right, bottom] = await tab.inShuka(`(() => { const r = root.querySelector("section:not([inert])").getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`);
  assert.ok(left >= 0 && top >= 0 && right <= 320 && bottom <= 560, `panel at ${[left, top, right, bottom]}`);
  await shot(tab, "narrow-panel");
  await tab.press("Close");
  await tab.call("Emulation.clearDeviceMetricsOverride");
});

const side = await browser.openTab(own("sidepanel"));
await step("sidebar: chats, and says when it cannot see the page", async () => {
  await text(side, "What are you curious about?");
  await wait(300);
  await shot(side, "sidebar-empty");
  await side.run(`document.querySelector("textarea").focus()`);
  await side.type("Why is the sea salty?");
  await side.key("Enter", { text: "\r", windowsVirtualKeyCode: 13 });
  await text(side, "Thinking…");
  assert.equal(await side.run(`document.querySelectorAll(".shuka[data-mood=thinking]").length`), 1);
  await shot(side, "sidebar-thinking");
  await text(side, "whole planet comfortable");
  assert.equal(await side.run(`document.querySelectorAll(".shuka").length`), 1);
  await text(side, "can't see this page");
  await shot(side, "sidebar");
  await side.call("Page.reload");
  await text(side, "Why is the sea salty?");
  await text(side, "whole planet comfortable");
});
await step("sidebar: keeps its place while words arrive, and keeps them after Stop", async () => {
  await side.call("Emulation.setDeviceMetricsOverride", { width: 360, height: 340, deviceScaleFactor: 1, mobile: false });
  runner.state.pace = 250;
  const list = `document.querySelector("ol").parentElement`;
  await side.run(`document.querySelector("textarea").focus()`);
  await side.type("And why does it move?");
  await side.key("Enter", { text: "\r", windowsVirtualKeyCode: 13 });
  const newest = `document.querySelector("ol > li:last-child p[aria-busy=true]")`;
  await side.until("the first words", () => side.run(`!!${newest}`));
  assert.ok(await side.run(`(() => { const l = ${list}; return l.scrollHeight > l.clientHeight && l.scrollHeight - l.scrollTop - l.clientHeight < 48; })()`), "it doesn't follow the words");
  await side.run(`window.streamed = ${newest}; ${list}.scrollTop = 0`);
  const before = await side.run("streamed.innerText.length");
  await side.until("more words", () => side.run(`streamed.innerText.length > ${before}`));
  await wait(100);
  assert.equal(await side.run(`${list}.scrollTop`), 0);
  await side.run(`document.querySelector('footer [aria-label="Stop"]').click()`);
  await side.until("the copy button", () => side.run(`!!document.querySelector("ol > li:last-child button")`));
  assert.ok(await side.run(`streamed.isConnected && streamed.innerText.startsWith("Warm water")`), "the words were lost or drawn again");
  await shot(side, "sidebar-stopped");
  runner.state.pace = 25;
  await side.call("Emulation.clearDeviceMetricsOverride");
});
await step("turns off on this site straight away, and on again", async () => {
  await tab.press("Shuka");
  await tab.press("Turn off on this site");
  await tab.until("Shuka to leave", () => tab.inShuka(`root.querySelectorAll("button").length === 0`));
  await text(options, "localhost");
  await options.run(`document.querySelector('[aria-label="Turn Shuka on again on localhost"]').click()`);
  await tab.until("Shuka to return", () => tab.inShuka(`root.querySelectorAll("button").length === 1`));
});
await step("does not fly in again on the next page", async () => {
  await tab.call("Page.reload");
  await wait(150);
  await tab.until("Shuka", () => tab.inShuka(`!!root.querySelector(".shuka")`));
  assert.equal(await tab.inShuka(`!!root.querySelector("[data-mood=flying]")`), false);
});
const popup = await browser.openTab(own("popup"));
const gallery = await browser.openTab(own("gallery"));
await step("popup and parts page open", async () => {
  await text(popup, "Unavailable on this page");
  await text(gallery, "Shuka's parts");
  await popup.call("Emulation.setDeviceMetricsOverride", { width: 320, height: 420, deviceScaleFactor: 2, mobile: false });
  await gallery.call("Emulation.setDeviceMetricsOverride", { width: 1100, height: 2500, deviceScaleFactor: 1, mobile: false });
  await options.call("Emulation.setDeviceMetricsOverride", { width: 900, height: 1250, deviceScaleFactor: 1, mobile: false });
  await side.call("Emulation.setDeviceMetricsOverride", { width: 360, height: 760, deviceScaleFactor: 1, mobile: false });
  await wait(400);
  await Promise.all([shot(popup, "popup"), shot(gallery, "gallery"), shot(options, "settings"), shot(side, "sidebar")]);
});
await step("own pages fit from 320 to 1440 wide", async () => {
  for (const [name, page] of Object.entries({ options, side, gallery })) {
    for (const width of [320, 768, 1024, 1440]) {
      await page.call("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
      const over = await page.run("document.documentElement.scrollWidth - innerWidth");
      assert.ok(over <= 0, `${name} is ${over}px too wide at ${width}`);
      if (width === 320) { await wait(100); await shot(page, `narrow-${name}`); }
    }
  }
});
await step("dropdown: ours by mouse and keyboard, and stays inside the window", async () => {
  const size = (width, height) => options.call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const pick = `[...document.querySelectorAll("select")].at(-1)`;
  const look = () => options.run(`(() => { const s = ${pick}, f = s.getBoundingClientRect(), o = [...s.options].map((e) => e.getBoundingClientRect()); return { open: s.matches(":open"), instant: "instant" in s.dataset, value: s.value, origin: s.style.getPropertyValue("--origin"), field: [f.x + f.width / 2, f.y + f.height / 2, f.top, f.bottom], first: o[0].top, left: o[0].left, right: o[0].right, last: o.at(-1).bottom, height: o[0].height, third: [o[2].x + 30, o[2].y + 20], picker: getComputedStyle(s, "::picker(select)").appearance }; })()`);
  const place = async (block) => { await options.run(`document.activeElement.blur(); ${pick}.scrollIntoView({ block: "${block}" })`); await wait(100); };
  const open = async () => { const { field } = await look(); await options.click(field[0], field[1]); await options.until("the list", async () => (await look()).open); await wait(250); return look(); };
  const esc = async () => { await options.key("Escape", { windowsVirtualKeyCode: 27 }); await options.until("the list to close", async () => !(await look()).open); await wait(200); };
  await options.call("Page.bringToFront");
  await size(900, 1700);
  await place("start");
  let now = await open();
  assert.equal(now.picker, "base-select");
  assert.ok(now.height >= 40 && now.first > now.field[3] && !now.instant && now.origin === "top", JSON.stringify(now));
  await options.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: now.third[0], y: now.third[1] });
  await wait(100);
  await shot(options, "dropdown");
  await options.click(...now.third);
  await options.until("Spanish", async () => { const { open, value } = await look(); return !open && value === "Spanish"; });
  await wait(200);
  await options.key(" ", { text: " ", code: "Space", windowsVirtualKeyCode: 32 });
  await options.until("the list by key", async () => { const { open, instant } = await look(); return open && instant; });
  await options.key("ArrowDown", { windowsVirtualKeyCode: 40 });
  await wait(100);
  await shot(options, "dropdown-keyboard");
  await options.key("Enter", { text: "\r", windowsVirtualKeyCode: 13 });
  await options.until("French", async () => { const { open, value } = await look(); return !open && value === "French"; });
  assert.ok(await options.run(`document.activeElement === ${pick}`), "the focus was lost");
  await size(900, 800);
  await place("end");
  now = await open();
  assert.ok(now.first < now.field[2] && now.origin === "bottom", `above: ${JSON.stringify(now)}`);
  await shot(options, "dropdown-above");
  await esc();
  await size(320, 360);
  await place("center");
  now = await open();
  assert.ok(now.left >= 0 && now.right <= 320, JSON.stringify(now));
  await shot(options, "dropdown-short");
  await esc();
  await size(900, 800);
  await options.run(`document.querySelector("select").scrollIntoView({ block: "center" })`);
  const [x, y] = await options.run(`(() => { const r = document.querySelector("select").getBoundingClientRect(); return [r.x + 40, r.y + 20]; })()`);
  await options.click(x, y);
  await wait(300);
  await shot(options, "dropdown-ai");
  await esc();
});
// Everything from here on asks the browser's page itself, so the clicks count as the user's own.
const flip = (page, label) => page.run(`[...document.querySelectorAll("label")].find((l) => l.innerText.startsWith("${label}")).querySelector("input").click()`);
const set = (page, label, value) => page.run(`(() => { const s = [...document.querySelectorAll("label")].find((l) => l.innerText === "${label}" || l.textContent === "${label}"); const field = document.getElementById(s.htmlFor); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(field, "${value}"); field.dispatchEvent(new Event("change", { bubbles: true })); })()`);
const choices = (page, label) => page.run(`(() => { const l = [...document.querySelectorAll("label")].find((l) => l.textContent === "${label}"); return l && [...document.getElementById(l.htmlFor).options].map((o) => (o.disabled ? "x " : "") + o.text); })()`);
await step("chooses the AI, model and effort, and asks with them", async () => {
  await options.call("Emulation.setDeviceMetricsOverride", { width: 900, height: 1300, deviceScaleFactor: 1, mobile: false });
  await options.run("scrollTo(0, 0)");
  const ais = await choices(options, "AI");
  assert.deepEqual(ais.slice(0, 4), ["Let hari-runner choose", "Claude Code", "Antigravity", "x Codex (not signed in)"]);
  assert.match(ais[4], /^x Claude - Work \(at its limit until /);
  await set(options, "AI", "claude");
  await options.until("the models", async () => (await choices(options, "Model"))?.includes("Opus"));
  assert.equal(await choices(options, "Effort"), undefined);
  await set(options, "Model", "opus");
  await options.until("the efforts", async () => (await choices(options, "Effort"))?.includes("Extra high"));
  await set(options, "Effort", "high");
  await wait(200);
  await shot(options, "ai-choice");
  await side.call("Page.bringToFront");
  await side.until("the same choice in the sidebar", () => side.run(`[...document.querySelectorAll("select")].map((s) => s.value).join() === "claude,opus,high"`));
  await wait(200);
  assert.ok(await side.run("document.documentElement.scrollWidth <= innerWidth"));
  await shot(side, "sidebar-ai");
  await side.run(`document.querySelector("textarea").focus()`);
  await side.type("And now?");
  const before = runner.state.asked.length;
  await side.key("Enter", { text: "\r", windowsVirtualKeyCode: 13 });
  await side.until("the question", () => runner.state.asked.length > before);
  assert.deepEqual([runner.state.asked.at(-1).model, runner.state.asked.at(-1).reasoning_effort], ["claude/opus", "high"]);
  runner.state.models = ["haiku"];
  await options.call("Page.bringToFront");
  await options.call("Page.reload");
  await text(options, "opus is no longer offered, so Claude Code uses its usual model.");
  await options.until("the usual model", async () => (await choices(options, "Effort")) === undefined);
  await shot(options, "model-gone");
});
await step("shows that it's checking, and what an older hari-runner can't do", async () => {
  const again = () => options.run(`[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Check again")).click()`);
  const dots = await options.run(`[...document.querySelector("select").options].map((o) => [o.textContent, o.dataset.state ?? "", o.disabled].join("|"))`);
  assert.ok(dots.includes("OpenCode (version 2 isn't supported yet)|blocked|true"), dots.join("; "));
  runner.state.slow = 1500;
  await again();
  await options.until("a spinner in the button", () => options.run(`!!document.querySelector("button[type=submit]:disabled svg")`));
  await text(options, "This can take about 10 seconds");
  assert.ok(await options.run(`document.querySelectorAll("select").length > 1`), "the choices went away while checking");
  await options.call("Page.reload");
  await text(options, "Looking for your AI");
  await wait(200);
  await shot(options, "checking");
  await text(options, "Your AI is connected");
  Object.assign(runner.state, { slow: 0, old: true });
  await again();
  await options.run(`(() => { const s = document.querySelector("select"); s.value = "gemini"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await text(options, "needs hari-runner 0.2 or newer");
  await shot(options, "old-runner");
  runner.state.old = false;
  await again();
  await text(options, "Your AI is connected");
  await options.run(`(() => { const s = document.querySelector("select"); s.value = "default"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await wait(300);
});
await step("marks free models at the right end, and the loader always turns", async () => {
  const angle = () => options.run(`getComputedStyle(document.querySelector("svg[class*=animate-spin]")).transform`);
  for (const value of ["no-preference", "reduce"]) {
    await options.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value }] });
    runner.state.slow = 1500;
    await options.call("Page.reload");
    await text(options, "Looking for your AI");
    const before = await angle();
    await wait(200);
    assert.notEqual(await angle(), before, `the loader stands still with ${value}`);
    runner.state.slow = 0;
    await text(options, "Your AI is connected");
  }
  await options.call("Emulation.setEmulatedMedia", { features: [] });
  await options.run(`(() => { const s = document.querySelector("select"); s.value = "gemini"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await options.until("the models", async () => (await choices(options, "Model"))?.length === 3);
  const [x, y] = await options.run(`(() => { const s = document.querySelectorAll("select")[1]; s.scrollIntoView({ block: "center" }); const r = s.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  await options.click(x, y);
  await wait(300);
  assert.equal(await options.run(`getComputedStyle(document.querySelector("option[data-tag]"), "::after").content`), '"Free"');
  await shot(options, "dropdown-free");
  await options.key("Escape", { windowsVirtualKeyCode: 27 });
  await options.run(`(() => { const s = document.querySelector("select"); s.value = "default"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await wait(300);
});
await step("adds another Claude account", async () => {
  await options.run(`[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Add another Claude")).click()`);
  await options.until("the field", () => options.run(`document.activeElement.maxLength === 30`));
  await options.type("Work & play");
  await text(options, 'hari-runner add claude-work-play --claude --label "Claude - Work play"');
  await wait(250);
  for (const width of [320, 900]) {
    await options.call("Emulation.setDeviceMetricsOverride", { width, height: 1300, deviceScaleFactor: 1, mobile: false });
    assert.ok(await options.run("document.documentElement.scrollWidth <= innerWidth"), `too wide at ${width}`);
    await wait(100);
    await shot(options, width === 320 ? "narrow-accounts" : "accounts");
  }
});
await step("turns hari-runner on and off, and on with the computer", async () => {
  await flip(options, "Run at startup");
  await options.until("startup", () => runner.state.startup);
  await wait(300);
  await flip(options, "hari-runner");
  await text(options, "Your AI is turned off");
  assert.equal(await options.run(`document.body.innerText.includes("Copy setup command")`), false);
  await wait(300);
  await shot(options, "off");
  // The browser's own question can't be clicked from a test, so a no is played here. The yes is this copy's from the start.
  await options.run(`(() => { const p = chrome.permissions; window.kept = [p.contains, p.request]; p.contains = async () => false; p.request = async (what) => { window.asked = what.permissions.join(); return false; }; })()`);
  await flip(options, "hari-runner");
  await text(options, "The browser said no");
  assert.equal(await options.run("window.asked"), "nativeMessaging");
  // Right after a yes, the page may not have the new ability yet. It opens again and goes on by itself.
  await options.run(`(() => { [chrome.permissions.contains, chrome.permissions.request] = window.kept; chrome.runtime.sendNativeMessage = undefined; })()`);
  await flip(options, "hari-runner");
  await text(options, "Shuka can't turn it on yet");
  await text(options, "Copy setup command");
  await shot(options, "no-starter");
  assert.equal(await options.run("window.asked"), undefined);
  await side.call("Page.bringToFront");
  await text(side, "hari-runner is off");
  await wait(200);
  await shot(side, "sidebar-off");
  await options.call("Page.bringToFront");
  await options.run(`chrome.runtime.sendNativeMessage = async (name) => { window.started = name; await fetch("data:,"); return { ok: true }; }`);
  runner.state.stopped = false;
  await flip(options, "hari-runner");
  await text(options, "Your AI is connected");
  assert.equal(await options.run("window.started"), "io.github.imnakul.hari_runner");
});
await step("settings stay still when the scrollbar comes and goes", async () => {
  const measure = async (height) => {
    await options.call("Emulation.setDeviceMetricsOverride", { width: 1440, height, deviceScaleFactor: 1, mobile: false });
    return options.run(`(() => { const page = document.documentElement; return { left: document.querySelector("main").getBoundingClientRect().left, scrolls: page.scrollHeight > page.clientHeight }; })()`);
  };
  const height = await options.run(`document.querySelector("main").offsetHeight`);
  const [roomy, tight] = [await measure(height + 40), await measure(height - 40)];
  assert.deepEqual([roomy.scrolls, tight.scrolls], [false, true]);
  assert.equal(roomy.left, tight.left);
  await shot(options, "settings-scrollbar");
});
await step("no errors in any page", async () => {
  // The browser logs wrong tokens, limits and the connection check (404 on purpose, see listProviders; models and startup in older versions). Nothing else may appear.
  assert.deepEqual([options, tab, side, popup, gallery].flatMap(({ problems }) => problems).filter((line) => !/40[13]|429|favicon|404 .*\/v1\/(providers(\/gemini\/models)?|startup)$|ERR_(CONNECTION|EMPTY)/.test(line)), []);
});
await step("a new build is picked up by itself, and open tabs get a working Shuka", async () => {
  await tab.call("Page.bringToFront");
  // The same files with a new build name, as if someone had built again. The settings are open, so they must come back.
  const old = readFileSync(join(copy, "build.txt"), "utf8");
  const files = readdirSync(copy, { recursive: true }).filter((file) => file.endsWith(".js")).map((file) => join(copy, file)).filter((file) => readFileSync(file, "utf8").includes(old));
  assert.ok(files.length >= 1, "the build name is missing from the code");
  for (const file of files) writeFileSync(file, readFileSync(file, "utf8").replaceAll(old, "newer"));
  writeFileSync(join(copy, "build.txt"), "newer");
  const settingsTabs = async () => (await browser.send("Target.getTargets")).targetInfos.filter(({ url }) => url.includes("/options.html")).map(({ targetId }) => targetId);
  await tab.call("Page.reload");
  await tab.until("the settings to open again", async () => { const ids = await settingsTabs(); return ids.length === 1 && ids[0] !== options.targetId; }, 10_000);
  await wait(1_000);
  assert.equal((await settingsTabs()).length, 1, "it keeps reloading");
  await tab.call("Page.bringToFront");
  await tab.until("the new Shuka", () => tab.inShuka(`!!root.querySelector("[data-mood=calm]")`));
  assert.equal(await tab.run(`document.querySelectorAll("shuka-buddy").length`), 1);
  await tab.press("Shuka");
  await tab.sees("Summarize page");
  await tab.press("Close Shuka's menu");
  await tab.gone("section");
});

await browser.close();
runner.close();
site.close();
rmSync(copy, { recursive: true, force: true });
console.log(failed === 0 ? "\nAll passed." : `\n${failed} failed.`);
process.exit(failed === 0 ? 0 : 1);
