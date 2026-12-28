import { expect, it } from "vitest";
import { claudeAccount } from "./accounts";

it("makes safe commands from any name", () => {
  expect(claudeAccount("Work", ["claude"])).toEqual({ add: 'hari-runner add claude-work --claude --label "Claude - Work"', login: "hari-runner login claude-work" });
  expect(claudeAccount("Claude – Work", ["claude-work"])?.login).toBe("hari-runner login claude-work-2");
  expect(claudeAccount('a"; $(rm) `x` %PATH% \\ !', [])?.add).toBe('hari-runner add claude-a-rm-x-path --claude --label "Claude - a rm x PATH"');
  expect(claudeAccount("काम", [])?.add).toBe('hari-runner add claude-extra --claude --label "Claude - काम"');
  expect(claudeAccount(' "" ', [])).toBeUndefined();
});
