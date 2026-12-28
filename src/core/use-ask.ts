import { useCallback, useEffect, useRef, useState } from "react";
import { askAi } from "./ask";
import type { Task } from "./messages";
import { RunnerFailure } from "./runner";

export type AskState =
  | { status: "idle"; text: string }
  | { status: "working"; text: string }
  | { status: "done"; text: string }
  | { status: "failed"; text: string; code: string; message: string };

type Ask = { state: AskState; start: (task: Task, onDone?: (answer: string) => void) => void; stop: () => void; retry: () => void };

/** One question at a time. Words that arrived before a stop or a failure stay in `text`. A new one, Stop, or closing the panel cancels the last, so a late answer never lands. */
export function useAsk(): Ask {
  const [state, setState] = useState<AskState>({ status: "idle", text: "" });
  const running = useRef<AbortController>(undefined);
  const last = useRef<() => void>(undefined);

  const start = useCallback((task: Task, onDone?: (answer: string) => void) => {
    const run = (): void => {
      running.current?.abort();
      const job = new AbortController();
      running.current = job;
      setState({ status: "working", text: "" });
      askAi(task, job.signal, (text) => { if (!job.signal.aborted) setState({ status: "working", text }); })
        .then((text) => {
          if (job.signal.aborted) return;
          setState({ status: "done", text });
          onDone?.(text);
        })
        .catch((error: unknown) => {
          if (job.signal.aborted) return;
          const { code, message } = error instanceof RunnerFailure ? error : { code: "unknown", message: "Something went wrong. Try again." };
          setState(({ text }) => ({ status: "failed", text, code, message }));
        });
    };
    last.current = run;
    run();
  }, []);

  const stop = useCallback(() => {
    running.current?.abort();
    setState(({ text }) => ({ status: "idle", text }));
  }, []);
  const retry = useCallback(() => last.current?.(), []);
  useEffect(() => () => running.current?.abort(), []);
  return { state, start, stop, retry };
}

/** True while words arrive and for a moment after, so Shuka's beak moves even when the answer lands in one piece. */
export function useTalking(state: AskState): boolean {
  const [spoken, setSpoken] = useState("");
  const text = state.status === "done" || state.status === "working" ? state.text : "";
  useEffect(() => {
    if (text === "") return;
    const timer = setTimeout(() => setSpoken(text), 1_100);
    return () => clearTimeout(timer);
  }, [text]);
  return text !== "" && spoken !== text;
}
