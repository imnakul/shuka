import type { Undo } from "../core/edits";

type Change = { undo: Undo };

/** Everything Shuka has changed on this page, newest last, so each change can be taken back. */
export class Changes {
  private list: Change[] = [];
  constructor(private readonly onCount: (count: number) => void) {}

  add(undo: Undo): Undo {
    const change: Change = { undo };
    this.list.push(change);
    this.onCount(this.list.length);
    return () => this.take(change);
  }

  undoAll(): void {
    for (const change of [...this.list].reverse()) this.take(change);
  }

  private take(change: Change): void {
    if (!this.list.includes(change)) return;
    this.list = this.list.filter((other) => other !== change);
    change.undo();
    this.onCount(this.list.length);
  }
}
