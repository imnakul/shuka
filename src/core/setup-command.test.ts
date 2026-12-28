import { describe, expect, it } from "vitest";
import { setupCommand } from "./setup-command";

const ORIGIN = "chrome-extension://abcdefghijklmnop";

describe("setup command", () => {
  const command = setupCommand(ORIGIN);
  const script = command.slice('node -e "'.length, -1);

  it("is one line that every terminal passes on unchanged", () => {
    expect(command).toBe(`node -e "${script}"`);
    expect(script).not.toMatch(/["$`%!\\\n]/);
  });
  it("is valid code that lets this copy of Shuka in", () => {
    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain(`hari-runner connect ${ORIGIN}`);
  });
});
