import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { loadSettings, parseSettings, saveSettings } from "./settings";
import { taskSchema } from "./messages";

beforeEach(() => fakeBrowser.reset());

describe("settings", () => {
  it("keeps good values when another is damaged", () => {
    expect(parseSettings({ token: "abc", port: "x", language: "Klingon" })).toMatchObject({ token: "abc", port: 4777, language: "English" });
    expect(parseSettings(null).showShuka).toBe(true);
    expect(parseSettings({ corner: "middle" }).corner).toBe("bottom-right");
  });
  it("changes one setting and keeps the rest", async () => {
    // The test browser has no locks, so this queue stands in for them.
    let last: Promise<unknown> = Promise.resolve();
    vi.stubGlobal("navigator", { locks: { request: (_: string, run: () => Promise<unknown>) => (last = last.then(run)) } });
    await Promise.all([saveSettings({ token: "abc" }), saveSettings({ offSites: ["bank.test"] })]);
    expect(await loadSettings()).toMatchObject({ token: "abc", offSites: ["bank.test"] });
  });
});

it("refuses tasks that are too long or unknown", () => {
  expect(taskSchema.safeParse({ kind: "simplify", text: "x".repeat(8_001) }).success).toBe(false);
  expect(taskSchema.safeParse({ kind: "run-code", text: "x" }).success).toBe(false);
});
