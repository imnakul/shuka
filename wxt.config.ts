import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

// The running code knows its build, and the file names the newest one. See src/core/refresh.ts.
const BUILD = Date.now().toString(36);

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  imports: false,
  vite: () => ({ plugins: [tailwindcss()], define: { __BUILD__: JSON.stringify(BUILD) } }),
  hooks: {
    "build:done": async ({ config }) => { if (config.command === "build") await writeFile(join(config.outDir, "build.txt"), BUILD); },
  },
  manifest: {
    name: "Shuka",
    description: "A little bird. A smarter web. Your AI companion for smarter browsing.",
    minimum_chrome_version: "116",
    permissions: ["activeTab", "scripting", "storage", "sidePanel"],
    // Asked for the first time you turn hari-runner on from Shuka. Its starter can do nothing else.
    optional_permissions: ["nativeMessaging"],
    // Only the AI runner on this computer. Every website is optional and asked for in Settings.
    host_permissions: ["http://127.0.0.1/*"],
    optional_host_permissions: ["http://*/*", "https://*/*"],
    icons: { 16: "icon/16.png", 32: "icon/32.png", 48: "icon/48.png", 128: "icon/128.png" },
    action: { default_title: "Shuka" },
    commands: {
      "ask-shuka": { suggested_key: { default: "Alt+Shift+S" }, description: "Ask Shuka on this page" },
    },
  },
});
