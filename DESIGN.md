# Shuka design system

The only design source. Values live in `src/styles/theme.css`, components in `src/ui/`. See them all live in the extension's `gallery.html`.

## Character

A friend sitting quietly at the edge of the page. Shuka speaks only when asked, says it in few words, and never covers what you are reading for longer than needed.

## Style: Dew

Light, nearly solid glass with soft green in one corner. One surface style (`dew`), one shadow (`shadow-lift`). Panels stay light on dark websites too; there is no dark theme yet.

## Colour

| Token | Value | Use |
|---|---|---|
| `ink` | `#19392e` | Text, icons, main buttons |
| `muted` | `#536b60` | Second-level text |
| `sprout` | `#d0efb1` | Main green: soft buttons, your messages, selection |
| `leaf` | `#b3d89c` | Second green: the line beside changed text |
| `active` | `#50835c` | Focus rings, and the scrollbar under the pointer. Too light for small text (4.4:1 on white) |
| `paper` / `surface` | `#fafcf5` / `#ffffff` | Page / fields |
| `scroll` | `#6f9c78` | Scrollbars, everywhere in Shuka |
| `line` / `field` | ink at 12% / 4% | Dividers / quiet fills |
| `off` / `off-ink` | `#e2e8df` / `#5f6b64` | Disabled |
| `alert` | `#a8421a` | Problems, always with words |

Orange belongs to the parrot. Never use it for UI.

## Type

Quicksand for names, titles and buttons. Plus Jakarta Sans for reading. Both ship inside the extension.

`type-brand` 24 · `type-title` 20 · `type-reply`, `type-message` 15 · `type-action`, `type-label`, `type-input` 14 · `type-note` 13. Nothing smaller.

## Space and shape

4px steps. Radius: `panel` 28, `control` 24, `card` 16, `full`. Controls are at least 40px high. Widths: `bar` 340, `panel` 400, `page` 640, `wide` 1000. Panels keep 20px from the window's edge (`max-w-window`). Pages that scroll as a whole get `steady` on `<html>`, so the scrollbar never moves the layout.

## Motion

| What | How |
|---|---|
| Panels and menus (`pop`) | Grow from what opened them, scale .95 → 1, 160ms in, 110ms out |
| Dropdowns (`dropdown`) | Same as menus, from the field's edge. The chevron turns over |
| Toasts (`rise`) | Up 12px, 200ms in, 130ms out, wait while hovered |
| Answers (`appear`) | Fade once, 200ms. Later words are added as they come. No fake typing. Words that arrived stay after Stop or an error. The sidebar follows new words unless the reader scrolled up |
| Shuka carried | Sits under the pointer, wings flapping, leaning into the direction (16° at most). Let go, it leaves with the speed it had and curves down into the nearest corner, 420–950ms by distance, then a small squash. It can be caught on the way |
| Loading | `Spinner` turns in 700ms, always beside words. With less motion it turns in 1400ms, as standing still looks stuck. Fields that are coming show `SelectLoading`, so nothing jumps |
| Press | Scale .96 |
| Opened by keyboard | No animation |
| Less motion (system or Settings) | Fades stay, movement goes |

Curves: `ease-out` (.23, 1, .32, 1), `ease-in-out` (.77, 0, .175, 1). Move only `transform` and `opacity`. Never `transition: all`.

## Shuka

- Five drawings, from left to right. Turning steps through them one at a time.
- Moods: `calm` (blinks), `thinking` (looks up, crest moves), `talking` (beak), `flying`.
- Flies on arrival, once per browser session, and when carried to another corner (drag it, with either button). It rests only in the four corners; the settings have the same choice for the keyboard.
- On its own settings page it lives in the corner as on websites, with a short menu. The page's header has only its head, so there is one Shuka.
- Its eyes and head follow the pointer anywhere on the page. Without a pointer it looks towards the page.
- Under 32px, use `ShukaHead`. On websites, add `halo` so the tail shows on dark pages.
- Always decoration: the words next to it carry the meaning.

## Components

| File | Components |
|---|---|
| `controls.tsx` | `Icon`, `Spinner`, `Bar`, `Button` (solid, soft, quiet, `busy`), `IconButton`, `CopyButton`, `CopyTextButton`, `Row`, `Switch`, `Choice`, `Field`, `Select`, `SelectLoading` |
| `surfaces.tsx` | `Panel`, `PanelHeader`, `Working`, `Reply`, `Trouble`, `AskBox`, `Toast` |
| `Shuka.tsx` | `Shuka`, `ShukaHead` |

`Select` is the browser's own dropdown with our styling (`appearance: base-select`), so keys, typing to find and screen readers work by themselves. The picked option is green with a tick. `data-tag` on an option shows a short word at its right end, such as Free. Before Chrome 135 the list looks plain but works the same.

`compact` makes it a quiet pill for tight places, and only screen readers get its label. Options that can't be picked are grey and say why in brackets. AIs also get a mark: a full dot can answer, a ring wasn't checked, a crossed ring can't.

`AiPicker.tsx` holds `AiPicker`: AI, model and effort, shown only where they exist. The settings show it full size, the sidebar `compact` under the question. Its data and the on/off switch come from `use-runner.ts`.

## Words

Plain and short. Buttons say what happens ("Show original"). Problems say what went wrong and what to do next. No blame, no exclamation marks.
