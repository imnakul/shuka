import { useState, type JSX } from "react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { claudeAccount } from "../../core/accounts";
import { Button, Field } from "../../ui/controls";
import { Code } from "./Setup";

/** Adds one more Claude account. The sign-in is Claude's own, so Shuka never sees it. */
export function AddClaude({ taken, isBusy, onRestart }: { taken: readonly string[]; isBusy: boolean; onRestart: () => void }): JSX.Element {
  const [isOpen, setOpen] = useState(false);
  const [name, setName] = useState("");
  const commands = claudeAccount(name, taken);
  if (!isOpen) return <Button look="quiet" icon={PlusSignIcon} className="-ml-4 justify-self-start" onClick={() => setOpen(true)}>Add another Claude account</Button>;
  return (
    <div className="appear grid gap-4 rounded-card border border-line p-4">
      <Field label="Name for this Claude account" placeholder="Work" maxLength={30} autoFocus value={name} onChange={(event) => setName(event.target.value)} />
      {commands !== undefined && (
        <ol className="type-reply grid list-decimal gap-4 pl-5 marker:text-muted">
          <li>Add it in a terminal. <Code>{commands.add}</Code></li>
          <li>Sign in to it on Claude's own page. Shuka never sees your password. <Code>{commands.login}</Code></li>
          <li>Come back and restart hari-runner. <span className="mt-1.5 block"><Button look="soft" disabled={isBusy} onClick={onRestart}>{isBusy ? "Restarting…" : "Restart hari-runner"}</Button></span></li>
        </ol>
      )}
      <Button look="quiet" className="-mb-2 -ml-4 justify-self-start" onClick={() => { setOpen(false); setName(""); }}>Close</Button>
    </div>
  );
}
