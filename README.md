<p align="center">
  <a href="https://shuka.nakulsrivastava.com"><img src="docs/images/hero.jpg" alt="Shuka, a chubby green parrot, in a misty green valley. A little bird. A smarter web." width="100%"></a>
</p>

<h1 align="center"><img src="public/icon/128.png" alt="" width="36" align="absmiddle"> Shuka</h1>

<p align="center">
  <b>A little bird. A smarter web.</b><br>
  A calm browsing buddy that explains, rewrites, restyles and hides things right on the page,<br>
  using the AI plan you already have.
</p>

<p align="center">
  <a href="https://shuka.nakulsrivastava.com"><b>Website</b></a> ·
  <a href="#try-it"><b>Try it</b></a> ·
  <a href="#privacy"><b>Privacy</b></a> ·
  <a href="https://github.com/imnakul/hari-runner"><b>hari-runner</b></a>
</p>

<p align="center">
  <img alt="Manifest V3" src="https://img.shields.io/badge/manifest-v3-19392e?labelColor=519d65">
  <img alt="Chrome and Edge" src="https://img.shields.io/badge/works_in-Chrome_%26_Edge-19392e?labelColor=519d65">
  <img alt="No analytics" src="https://img.shields.io/badge/analytics-none-19392e?labelColor=519d65">
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-19392e?labelColor=519d65">
</p>

---

Shuka (शुक) is Sanskrit for parrot, and the name of the sage who narrates the Shrimad Bhagavatam. A sakha is a close friend. Shuka sits quietly in the corner and speaks only when you ask.

## What it does

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/simplify.png" alt="A hard paragraph replaced by a simple sentence, with an Undo button"><br><b>Simplify in place</b><br>Select hard text and read it in simple words, right where it was.</td>
<td width="50%" valign="top"><img src="docs/images/explain.png" alt="A panel beside the selected text explaining it in simple words"><br><b>Explain</b><br>Get the idea, then ask for an example. Translate and ask your own question too.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/draft.png" alt="A formal sentence in a text box reworded to sound casual, with a Replace draft button"><br><b>Reword your draft</b><br>Make it casual, clearer or shorter. Nothing is replaced until you say so.</td>
<td width="50%" valign="top"><img src="docs/images/change.png" alt="The request Make the title green, and the page's title now green"><br><b>Change the page</b><br>Say "make the title green" or "hide the sidebar". Every change can be undone.</td>
</tr>
</table>

<sub>Pictures of the real extension, with sample answers.</sub>

**And for the whole page:** summarize it, hide distractions, or chat about it in the sidebar.

## Try it

1. `npm install && npm run build`
2. Open `chrome://extensions` (or `edge://extensions`), turn on Developer mode, choose **Load unpacked** and pick `.output/chrome-mv3`.
3. Open Shuka's settings and use **Copy setup command** to connect [hari-runner](https://github.com/imnakul/hari-runner), which runs your own Claude, Codex or other plan on your computer.

Call Shuka with the toolbar button or `Alt+Shift+S`.

## How it works

```mermaid
flowchart LR
  A[You ask on a page] --> B[Shuka<br>in your browser]
  B --> C[hari-runner<br>on your computer]
  C --> D[Your own AI plan<br>Claude, Codex or another]
  D --> C --> B
```

## Privacy

Nothing leaves the page until you ask. Then the text you selected, or the page's visible text, goes to hari-runner on your computer and from there to the AI you chose. Shuka doesn't read passwords or what you type in forms, unless you select your own draft and ask for help. The AI can't run code on a page. No analytics.

## Limits today

- The on/off switches, the model choice and answers that appear while they are written need hari-runner 0.2, which isn't released yet.
- Rewritten text loses its links and bold words until you choose **Show original**.
- Browser pages, the extension store and PDF viewers don't allow extensions.

## Development

```bash
npm run dev      # try changes live
npm run check    # types, lint, tests and build
npm run e2e      # use the built extension in a real browser
```

See [AGENTS.md](AGENTS.md) for all commands and rules, and [DESIGN.md](DESIGN.md) for the design system.

## Licence

[MIT](LICENSE)
