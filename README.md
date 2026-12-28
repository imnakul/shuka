# Shuka

**Your sakha on every page.** A calm browsing buddy that explains, rewrites, restyles and hides things right on the page, using the AI plan you already have.

Shuka (शुक) is Sanskrit for parrot, and the name of the sage who narrates the Shrimad Bhagavatam. A sakha is a close friend.

## What it does

- **Select text:** explain, simplify in place, translate, or ask about it.
- **Select your draft:** make it casual, clearer or shorter.
- **Ask for a change:** "make the title green", "hide the sidebar", "rewrite this in simple words". Every change can be undone.
- **Whole page:** summarize, hide distractions, or chat in the sidebar.

## Try it

1. `npm install && npm run build`
2. Open `chrome://extensions` (or `edge://extensions`), turn on Developer mode, choose **Load unpacked** and pick `.output/chrome-mv3`.
3. Open Shuka's settings and use **Copy setup command** to connect [hari-runner](https://github.com/imnakul/hari-runner), which runs your own Claude, Codex or other plan on your computer.

Call Shuka with the toolbar button or `Alt+Shift+S`.

## Privacy

Nothing leaves the page until you ask. Then the text you selected, or the page's visible text, goes to hari-runner on your computer and from there to the AI you chose. Shuka doesn't read passwords or what you type in forms, unless you select your own draft and ask for help. The AI can't run code on a page. No analytics.

## Limits today

- The on/off switches, the model choice and answers that appear while they are written need hari-runner 0.2, which isn't released yet.
- Rewritten text loses its links and bold words until you choose **Show original**.
- Browser pages, the extension store and PDF viewers don't allow extensions.

## Development

See [AGENTS.md](AGENTS.md) for commands and rules, and [DESIGN.md](DESIGN.md) for the design system. MIT licence.
