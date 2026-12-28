import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { loadSettings, parseSettings, saveSettings } from "./settings";
import { taskSchema } from "./messages";

beforeEach(() => fakeBrowser.reset());

describe("settings", () => {
  it("keeps good values when another is damaged", () => {
    expect(parseSettings({ token: "abc", port: "x", language: "Klingon" })).toMatchObject({ token: "abc", port: 4777, language: "English" });
    expect(parseSettings(null).showShuka).toBe(true);
  });
  it("changes one setting and keeps the rest", async () => {
    await saveSettings({ token: "abc" });
    await saveSettings({ offSites: ["bank.test"] });
    expect(await loadSettings()).toMatchObject({ token: "abc", offSites: ["bank.test"] });
  });
});

it("refuses tasks that are too long or unknown", () => {
  expect(taskSchema.safeParse({ kind: "simplify", text: "x".repeat(8_001) }).success).toBe(false);
  expect(taskSchema.safeParse({ kind: "run-code", text: "x" }).success).toBe(false);
});
