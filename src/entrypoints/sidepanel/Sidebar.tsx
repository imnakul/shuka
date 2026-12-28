import { useEffect, useRef, useState, type JSX, type ReactNode } from "react";
import { PlusSignIcon, Settings02Icon } from "@hugeicons/core-free-icons";
import { browser } from "wxt/browser";
import { z } from "zod";
import { chatMessageSchema, type ChatMessage, type PageText } from "../../core/messages";
import { currentTab, readTab } from "../../core/tabs";
import { useAsk, useTalking } from "../../core/use-ask";
import { Button, CopyButton, IconButton, Switch } from "../../ui/controls";
import { Shuka, type Mood } from "../../ui/Shuka";
import { AskBox, Reply, Trouble, Working } from "../../ui/surfaces";
import { useEverywhere, useSettings } from "../../ui/use-settings";
import { AiBar } from "./AiBar";

const messageSchema = chatMessageSchema.extend({ page: z.string().optional() });
type Message = z.infer<typeof messageSchema>;
const KEY = "chat";
const MAX_SENT = 40;
/** How many pixels from the end still count as reading the newest words. */
const NEAR_END = 48;
const STARTERS = ["What matters on this page?", "Explain this page simply", "What should I question here?"];

/** The conversation lasts until the browser closes. It is never written to disk. */
function useChat(): [Message[], (messages: Message[]) => void] {
  const [messages, setMessages] = useState<Message[]>([]);
  useEffect(() => void browser.storage.session.get(KEY).then((stored) => {
    const parsed = z.array(messageSchema).safeParse(stored[KEY]);
    if (parsed.success) setMessages(parsed.data);
  }), []);
  return [messages, (next) => { setMessages(next); void browser.storage.session.set({ [KEY]: next }); }];
}

/** Shuka's side of the chat. Only the newest turn has a mood, so there is one parrot and it stays with the words. */
function Turn({ mood, children }: { mood?: Mood; children: ReactNode }): JSX.Element {
  return (
    <div className="flex gap-2">
      <div className="-mt-1 w-8 shrink-0">{mood !== undefined && <Shuka size={32} pose="slightly-right" mood={mood} />}</div>
      <div className="grid min-w-0 grow gap-1">{children}</div>
    </div>
  );
}

export function Sidebar(): JSX.Element {
  const [messages, save] = useChat();
  const { state, start, stop, retry } = useAsk();
  const talking = useTalking(state);
  const [usePage, setUsePage] = useState(true);
  const [pageNote, setPageNote] = useState<"off" | "blocked">();
  const [everywhere, setEverywhere] = useEverywhere();
  const [settings, change] = useSettings();
  const end = useRef<HTMLDivElement>(null);
  // Follow the words as they arrive, unless the reader has scrolled up.
  const following = useRef(true);
  // Braces matter: newer browsers return a promise here, which React would take for a cleanup function.
  useEffect(() => { if (following.current) end.current?.scrollIntoView({ block: "end" }); }, [messages, state]);

  const send = async (text: string): Promise<void> => {
    following.current = true;
    let page: PageText | undefined;
    setPageNote(undefined);
    if (usePage) {
      const tab = await currentTab();
      const read = tab === undefined ? "blocked" : await readTab(tab.id);
      if (typeof read === "string") setPageNote(read);
      else page = read;
    }
    const asked: Message[] = [...messages, { role: "user", content: text, ...(page === undefined ? {} : { page: page.title || "This page" }) }];
    save(asked);
    const sent: ChatMessage[] = asked.slice(-MAX_SENT).map(({ role, content }) => ({ role, content }));
    // A shortened conversation must still open with the user.
    while (sent[0]?.role === "assistant") sent.shift();
    start({ kind: "chat", messages: sent, ...(page === undefined ? {} : { page }) }, (answer) => save([...asked, { role: "assistant", content: answer }]));
  };

  const stopHere = (): void => {
    if (state.status === "working" && state.text !== "") save([...messages, { role: "assistant", content: state.text }]);
    stop();
  };

  const empty = messages.length === 0;
  const answering = state.status === "working" || state.status === "failed";
  // The answer being written has the place it will keep, so nothing blinks when it is finished.
  const turns: (Message | undefined)[] = answering ? [...messages, undefined] : messages;
  const mood: Mood = talking ? "talking" : state.status === "working" ? "thinking" : "calm";
  return (
    <main className="flex h-dvh min-w-0 flex-col">
      {/* The browser's own bar above already shows the name, the icon and a close button. */}
      <header className="flex justify-end gap-2 px-2 pt-2">
        <h1 className="sr-only">Shuka</h1>
        <IconButton label="New chat" icon={PlusSignIcon} disabled={empty} onClick={() => { stop(); save([]); }} />
        <IconButton label="Settings" icon={Settings02Icon} onClick={() => void browser.runtime.openOptionsPage()} />
      </header>

      <div
        className="min-h-0 grow overflow-y-auto p-4"
        onScroll={({ currentTarget: box }) => { following.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_END; }}
      >
        {empty && (
          <div className="grid h-full content-center justify-items-center gap-4 text-center">
            <Shuka size={112} pose="front" />
            <h2 className="type-title">What are you curious about?</h2>
            <div className="flex flex-wrap justify-center gap-2">
              {STARTERS.map((starter) => <Button key={starter} look="soft" onClick={() => void send(starter)}>{starter}</Button>)}
            </div>
          </div>
        )}
        <ol role="list" className="grid gap-5">
          {turns.map((message, index) => (
            <li key={index} className={message?.role === "user" ? "grid max-w-11/12 justify-items-end gap-1 justify-self-end" : undefined}>
              {message?.role === "user" ? (
                <>
                  <p className="type-message rounded-card bg-sprout px-3.5 py-2.5 wrap-anywhere whitespace-pre-line">{message.content}</p>
                  {message.page !== undefined && <p className="type-note max-w-full truncate text-muted">With this page: {message.page}</p>}
                </>
              ) : (
                <Turn mood={index === turns.length - 1 ? mood : undefined}>
                  {message === undefined && state.status === "working" && state.text === "" && <Working label="Thinking…" onStop={stopHere} />}
                  {(message?.content ?? state.text) !== "" && <Reply busy={message === undefined && state.status === "working"}>{message?.content ?? state.text}</Reply>}
                  {message === undefined && state.status === "failed" && <Trouble {...state} onRetry={retry} onSettings={() => void browser.runtime.openOptionsPage()} />}
                  {message !== undefined && <div className="-ml-2.5"><CopyButton text={message.content} label="Copy answer" /></div>}
                </Turn>
              )}
            </li>
          ))}
        </ol>
        <div ref={end} />
      </div>

      <footer className="grid gap-2 border-t border-line p-3">
        {pageNote !== undefined && (
          <div role="status" className="type-note grid justify-items-start gap-2 rounded-card bg-field p-3">
            {pageNote === "off" ? "Shuka is turned off on this site, so the answer doesn't use the page." : "Shuka can't see this page, so the answer doesn't use it. Click Shuka in the toolbar while on the page, or let Shuka onto every page."}
            {pageNote === "blocked" && everywhere === false && <Button look="soft" onClick={() => setEverywhere(true)}>Allow on every page</Button>}
          </div>
        )}
        <Switch label="Use the current page" checked={usePage} onChange={(event) => setUsePage(event.target.checked)} className="px-1" />
        <AskBox label="Ask Shuka" placeholder={empty ? "Ask anything" : "Ask a follow-up"} busy={state.status === "working"} onSend={(text) => void send(text)} onStop={stopHere} />
        {settings !== undefined && settings.token !== "" && <AiBar settings={settings} change={change} />}
      </footer>
    </main>
  );
}
