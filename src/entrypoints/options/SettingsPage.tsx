import type { JSX, ReactNode } from "react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import type { Corner } from "../../core/messages";
import { LANGUAGES, type Settings } from "../../core/settings";
import { IconButton, Select, Switch } from "../../ui/controls";
import { ShukaHead } from "../../ui/Shuka";
import { useEverywhere, useSettings } from "../../ui/use-settings";
import { Connect } from "./Connect";

const CORNER_NAMES: Record<Corner, string> = { "bottom-right": "Bottom right", "bottom-left": "Bottom left", "top-right": "Top right", "top-left": "Top left" };

function Section({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <section className="grid gap-4 border-t border-line pt-6">
      <h2 className="type-title">{title}</h2>
      {children}
    </section>
  );
}

function Loaded({ settings, change }: { settings: Settings; change: (next: Partial<Settings>) => void }): JSX.Element {
  const [everywhere, setEverywhere] = useEverywhere();
  return (
    <>
      <Connect settings={settings} change={change} />
      <Section title="Where Shuka goes">
        <Switch label="On every page" note="When this is off, Shuka comes only to pages where you call it from the toolbar." checked={everywhere ?? false} disabled={everywhere === undefined} onChange={(event) => setEverywhere(event.target.checked)} />
        {settings.offSites.length > 0 && (
          <div>
            <h3 className="type-label">Turned off on</h3>
            <ul role="list" className="mt-1">
              {settings.offSites.map((site) => (
                <li key={site} className="type-input flex min-h-11 items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{site}</span>
                  <IconButton label={`Turn Shuka on again on ${site}`} icon={Cancel01Icon} className="-mr-2" onClick={() => change({ offSites: settings.offSites.filter((other) => other !== site) })} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>
      <Section title="How Shuka behaves">
        <Switch label="Show Shuka in the corner" note="Drag Shuka to carry it to another corner, here or on any page." checked={settings.showShuka} onChange={(event) => change({ showShuka: event.target.checked })} />
        <Switch label="Offer help when I select text" checked={settings.selectionBar} onChange={(event) => change({ selectionBar: event.target.checked })} />
        <Switch label="Reduce motion" note="Shuka stops flying and flapping. It also follows your computer's own motion setting." checked={settings.reduceMotion} onChange={(event) => change({ reduceMotion: event.target.checked })} />
        <Select label="Shuka's corner" className="max-w-60" disabled={!settings.showShuka} value={settings.corner} onChange={(event) => change({ corner: event.target.value as Corner })}>
          {Object.entries(CORNER_NAMES).map(([corner, name]) => <option key={corner} value={corner}>{name}</option>)}
        </Select>
        <Select label="Translate into" className="max-w-60" value={settings.language} onChange={(event) => change({ language: event.target.value as Settings["language"] })}>
          {LANGUAGES.map((language) => <option key={language}>{language}</option>)}
        </Select>
      </Section>
      <Section title="What leaves this computer">
        <p className="type-reply">Nothing, until you ask for something. Then the text you selected, or the page's visible text, goes to hari-runner on this computer and from there to the AI you chose. Shuka never reads passwords or what you type in forms, unless you select your own draft and ask for help with it.</p>
      </Section>
    </>
  );
}

export function SettingsPage(): JSX.Element {
  const [settings, change] = useSettings();
  return (
    <main className="mx-auto grid max-w-page gap-8 px-5 pt-10 pb-28">
      <header className="flex items-center gap-4">
        <ShukaHead size={56} />
        <div>
          <h1 className="type-brand">Shuka</h1>
          <p className="type-reply text-muted">A little bird. A smarter web.</p>
        </div>
      </header>
      {settings !== undefined && <Loaded settings={settings} change={change} />}
    </main>
  );
}
