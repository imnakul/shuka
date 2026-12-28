import type { JSX } from "react";
import { BubbleChatIcon, File02Icon, PowerOffIcon, Settings02Icon, SidebarRight01Icon, Undo02Icon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { Row } from "../ui/controls";
import { Panel } from "../ui/surfaces";

export type MenuAction = "ask" | "summarize" | "declutter" | "sidebar" | "undo-all" | "off" | "settings";

export function Menu({ changes, instant, leaving, onPick }: { changes: number; instant: boolean; leaving: boolean; onPick: (action: MenuAction) => void }): JSX.Element {
  return (
    <Panel aria-label="Shuka's menu" instant={instant} leaving={leaving} className="w-72 p-3">
      <Row icon={BubbleChatIcon} onClick={() => onPick("ask")}>Ask or change this page</Row>
      <Row icon={File02Icon} onClick={() => onPick("summarize")}>Summarize page</Row>
      <Row icon={ViewOffIcon} onClick={() => onPick("declutter")}>Hide distractions</Row>
      <Row icon={SidebarRight01Icon} onClick={() => onPick("sidebar")}>Open sidebar</Row>
      {changes > 0 && <Row icon={Undo02Icon} onClick={() => onPick("undo-all")}>Undo all changes</Row>}
      <hr className="mx-3 my-2 border-line" />
      <Row icon={PowerOffIcon} onClick={() => onPick("off")}>Turn off on this site</Row>
      <Row icon={Settings02Icon} onClick={() => onPick("settings")}>Settings</Row>
    </Panel>
  );
}
