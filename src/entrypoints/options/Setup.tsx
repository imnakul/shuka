import type { JSX } from "react";
import { setupCommand } from "../../core/setup-command";
import { CopyButton, CopyTextButton } from "../../ui/controls";

/** One terminal line with a copy button. */
export function Code({ children }: { children: string }): JSX.Element {
  return (
    <span className="mt-1.5 flex items-center gap-2 rounded-card bg-field py-1 pr-1 pl-3.5">
      <code className="min-w-0 grow text-sm wrap-anywhere">{children}</code>
      <CopyButton text={children} />
    </span>
  );
}

/** Two ways to set hari-runner up: one command, or the same steps by hand. */
export function Setup(): JSX.Element {
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 rounded-card bg-field p-4 sm:flex sm:items-center sm:justify-between sm:gap-5">
        <div>
          <h3 className="type-label">Do all four steps at once</h3>
          <p className="type-note text-muted">Copy this, paste it into PowerShell or Terminal and press Enter. When it says Done, close that window. Your token is copied for you, ready to paste below.</p>
        </div>
        <CopyTextButton text={setupCommand(location.origin)} label="Copy setup command" className="shrink-0 justify-self-start" />
      </div>
      <p className="type-label flex items-center gap-4 text-muted before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line">OR</p>
      <div>
        <h3 className="type-label">Do them one by one</h3>
        <ol className="type-reply mt-2 grid list-decimal gap-4 pl-5 marker:text-muted">
          <li>Install hari-runner in a terminal. It needs Node.js. <Code>npm install -g hari-runner@latest</Code></li>
          <li>Let Shuka use it, and turn it on later. <Code>{`hari-runner connect ${location.origin}`}</Code></li>
          <li>Start it. No window has to stay open. <Code>hari-runner start --background</Code></li>
          <li>Get your token and paste it below. <Code>hari-runner token</Code></li>
        </ol>
      </div>
    </div>
  );
}
