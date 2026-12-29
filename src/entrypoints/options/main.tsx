import "../../styles/fonts.css";
import "../../styles/theme.css";
import { browser } from "wxt/browser";
import type { ToBackground } from "../../core/messages";
import { refreshIfOld } from "../../core/refresh";
import { startOnPage } from "../../page/start";
import { showPage } from "../../ui/show-page";
import { SettingsPage } from "./SettingsPage";

showPage(<SettingsPage />);
startOnPage({ home: true });
// This page is read fresh from the folder, so it notices a background left behind by an older build, even one too old to answer.
void browser.runtime.sendMessage({ type: "build" } satisfies ToBackground).catch(() => undefined).then(refreshIfOld).catch(() => undefined);
