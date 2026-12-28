import { useEffect, useState, type JSX } from "react";
import { BubbleChatIcon, File02Icon, Globe02Icon, Settings02Icon, SidebarRight01Icon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { browser } from "wxt/browser";
import type { PageAction } from "../../core/messages";
import { currentTab, tellPage, wakePage } from "../../core/tabs";
import { Button, IconButton, Row, Switch } from "../../ui/controls";
import { Shuka } from "../../ui/Shuka";
import { useEverywhere, useSettings } from "../../ui/use-settings";

type Tab = { id: number; windowId: number; host: string | undefined };

export function Popup(): JSX.Element {
  const [settings, change] = useSettings();
  const [everywhere, setEverywhere] = useEverywhere();
  const [tab, setTab] = useState<Tab | null>();
  const [blocked, setBlocked] = useState(false);
  useEffect(() => void currentTab().then((found) => setTab(found ?? null)), []);

  if (settings === undefined || tab === undefined || everywhere === undefined) return <main aria-busy="true" className="h-96 w-80" />;

  const host = tab?.host;
  const off = host !== undefined && settings.offSites.includes(host);
  const unavailable = host === undefined || blocked;
  const openSettings = (): void => { void browser.runtime.openOptionsPage().then(() => close()); };
  const run = async (action: PageAction): Promise<void> => {
    if (tab === null || !(await wakePage(tab.id))) return setBlocked(true);
    await tellPage(tab.id, { type: "do", action, byKeyboard: false }).catch(() => undefined);
    close();
  };

  return (
    <main className="grid w-80 gap-3 p-4">
      <header className="flex items-center gap-2">
        <Shuka size={48} pose="slightly-right" />
        <div className="min-w-0 grow">
          <h1 className="type-title">Shuka</h1>
          <p className="type-note truncate text-muted">{host ?? "Not on this page"}</p>
        </div>
        <IconButton label="Settings" icon={Settings02Icon} onClick={openSettings} className="-mr-2" />
      </header>

      {settings.token === "" && (
        <section className="grid gap-3 rounded-card bg-sprout p-4">
          <p className="type-message">Shuka runs on the AI plan you already have. Connect it once and you're set.</p>
          <Button onClick={openSettings}>Connect your AI</Button>
        </section>
      )}

      {unavailable ? (
        <section className="rounded-card bg-field p-4">
          <h2 className="type-label">Unavailable on this page</h2>
          <p className="type-note text-muted">Browsers keep extensions off their own pages and stores. Open any website and Shuka can help there.</p>
        </section>
      ) : (
        <>
          <div className="-mx-1">
            <Row icon={BubbleChatIcon} disabled={off} onClick={() => void run("ask")}>Ask or change this page</Row>
            <Row icon={File02Icon} disabled={off} onClick={() => void run("summarize")}>Summarize page</Row>
            <Row icon={ViewOffIcon} disabled={off} onClick={() => void run("declutter")}>Hide distractions</Row>
          </div>
          <Switch
            label="On for this site"
            checked={!off}
            className="border-t border-line px-2 pt-3"
            onChange={(event) => {
              change({ offSites: event.target.checked ? settings.offSites.filter((site) => site !== host) : [...settings.offSites, host] });
              if (event.target.checked && tab !== null) void wakePage(tab.id);
            }}
          />
        </>
      )}

      <div className="-mx-1 border-t border-line pt-2">
        <Row icon={SidebarRight01Icon} onClick={() => { if (tab !== null) void browser.sidePanel.open({ windowId: tab.windowId }).then(() => close()); }}>Open sidebar</Row>
        {!everywhere && <Row icon={Globe02Icon} note="Now Shuka only comes when you call." onClick={() => setEverywhere(true)}>Keep Shuka on every page</Row>}
      </div>
    </main>
  );
}
