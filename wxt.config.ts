import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  imports: false,
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    name: "Shuka",
    description: "Your sakha on every page. A calm browsing buddy that runs on the AI plan you already have.",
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
