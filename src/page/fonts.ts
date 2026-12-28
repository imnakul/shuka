import { browser } from "wxt/browser";
import { z } from "zod";
import type { ToBackground } from "../core/messages";

const filesSchema = z.array(z.object({ name: z.string(), data: z.string() }));
const EXTENDED = "U+0100-02BA, U+1E00-1E9F, U+1EF2-1EFF, U+20A0-20C0";

/** Adds the fonts from bytes, so a page's security rules cannot block them and the page cannot spot the extension's files. */
export async function addFonts(): Promise<void> {
  const files = filesSchema.safeParse(await browser.runtime.sendMessage({ type: "fonts" } satisfies ToBackground));
  if (!files.success) return;
  for (const { name, data } of files.data) {
    const display = name.startsWith("quicksand");
    const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
    document.fonts.add(new FontFace(display ? "Shuka Display" : "Shuka Reading", bytes, { weight: display ? "300 700" : "200 800", ...(name.endsWith("-ext") ? { unicodeRange: EXTENDED } : {}) }));
  }
}
