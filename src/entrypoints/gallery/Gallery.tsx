import { useState, type JSX, type ReactNode } from "react";
import { BubbleChatIcon, Settings02Icon, SidebarRight01Icon } from "@hugeicons/core-free-icons";
import { TONES, type Tone } from "../../core/messages";
import { LANGUAGES } from "../../core/settings";
import { Button, Choice, CopyButton, Field, IconButton, Row, Select, SelectLoading, Switch } from "../../ui/controls";
import { Shuka, ShukaHead, type Mood } from "../../ui/Shuka";
import { POSES } from "../../ui/shuka-art";
import { AskBox, Panel, PanelHeader, Reply, Toast, Trouble, Working } from "../../ui/surfaces";

const nothing = (): void => undefined;
const MOODS: Mood[] = ["calm", "thinking", "talking", "flying"];

function Group({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <section className="grid grid-cols-1 gap-4 border-t border-line pt-6">
      <h2 className="type-title">{title}</h2>
      <div className="flex flex-wrap items-center gap-5">{children}</div>
    </section>
  );
}

/** Every shared part in every state. Add new parts to src/ui, then show them here. */
export function Gallery(): JSX.Element {
  const [tone, setTone] = useState<Tone>("casual");
  const [turn, setTurn] = useState(2);
  return (
    <main className="mx-auto grid max-w-wide grid-cols-1 gap-8 px-5 py-10">
      <h1 className="type-brand">Shuka's parts</h1>
      <Group title="Shuka">
        {POSES.map((pose) => <Shuka key={pose} size={96} pose={pose} />)}
        {MOODS.map((mood) => <figure key={mood}><Shuka size={96} pose={mood === "flying" ? "left" : "slightly-right"} mood={mood} /><figcaption className="type-note text-center text-muted">{mood}</figcaption></figure>)}
        <figure className="grid justify-items-center"><Shuka size={96} pose={POSES[turn]} /><Button look="soft" onClick={() => setTurn(turn === 4 ? 0 : 4)}>Turn</Button></figure>
        <span className="rounded-card bg-ink p-4"><Shuka size={96} pose="left" className="halo" /></span>
        <ShukaHead size={32} /><ShukaHead size={16} />
      </Group>
      <Group title="Buttons">
        <Button>Replace draft</Button><Button look="soft">Give an example</Button><Button look="quiet">Try again</Button><Button disabled>Replace draft</Button><Button busy>Checking…</Button>
        <IconButton label="Settings" icon={Settings02Icon} /><IconButton label="Settings" icon={Settings02Icon} look="solid" /><CopyButton text="Copied from the gallery" />
      </Group>
      <Group title="Choices">
        <Choice label="Tone" value={tone} onChange={setTone} options={TONES.map((value) => ({ value, label: value }))} />
        <Switch label="On every page" note="A short explanation." defaultChecked /><Switch label="Reduce motion" /><Switch label="Not available" disabled />
      </Group>
      <Group title="Fields">
        <Field label="Token" placeholder="Paste it here" note="From hari-runner." /><Select label="Translate into">{LANGUAGES.map((language) => <option key={language}>{language}</option>)}</Select>
        <Select compact label="AI" className="justify-self-start"><option data-state="ready">Claude Code</option><option data-state="unsure">Command Code (not checked)</option><option data-state="blocked" disabled>Codex (not signed in)</option></Select>
        <Select label="Model"><option>Usual model (Opus 5.6)</option><option>Sonnet 5.6</option><option data-tag="Free">stealth/crux-alpha</option></Select>
        <SelectLoading label="Model" /><SelectLoading compact label="Model" />
        <div className="w-80 max-w-full"><AskBox label="Ask" placeholder="Ask, or say what to change" busy={false} onSend={nothing} onStop={nothing} /></div>
        <div className="w-80 max-w-full"><AskBox label="Ask" placeholder="Ask a follow-up" busy onSend={nothing} onStop={nothing} /></div>
      </Group>
      <Group title="Surfaces">
        <Panel className="grid w-panel gap-4"><PanelHeader title="In simple words" onClose={nothing}><CopyButton text="" /></PanelHeader><Reply>The ocean moves heat around the planet, a bit like warm water flowing through pipes in a house.</Reply></Panel>
        <Panel className="grid w-panel gap-4"><PanelHeader title="In short" mood="thinking" onClose={nothing} /><Working label="Reading this page…" onStop={nothing} /></Panel>
        <Panel className="w-72 p-3"><Row icon={BubbleChatIcon}>Ask or change this page</Row><Row icon={SidebarRight01Icon} note="A short note">Open sidebar</Row><Row icon={Settings02Icon} disabled>Not now</Row></Panel>
        <Toast text="Draft replaced" action={{ label: "Undo", run: nothing }} leaving={false} />
      </Group>
      <Group title="Trouble">
        {["no_token", "unreachable", "forbidden", "unauthorized", "limit_reached", "timeout"].map((code) => <Panel key={code} className="w-72"><Trouble code={code} message="It opens again at 6:30 PM." onRetry={nothing} onSettings={nothing} /></Panel>)}
      </Group>
    </main>
  );
}
