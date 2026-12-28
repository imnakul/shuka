import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { loadSettings, onSettings } from "../core/settings";

/** Shows one of Shuka's own pages, following the user's motion setting. */
export function showPage(page: ReactNode): void {
  const root = document.getElementById("root");
  if (root === null) return;
  const calm = ({ reduceMotion }: { reduceMotion: boolean }): void => { document.documentElement.toggleAttribute("data-calm", reduceMotion); };
  void loadSettings().then(calm);
  onSettings(calm);
  createRoot(root).render(page);
}
