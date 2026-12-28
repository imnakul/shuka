export type Rect = { left: number; top: number; right: number; bottom: number };

const EDGE = 12;
const GAP = 10;

export type Spot = { left: number; top?: number; bottom?: number; maxHeight: number; origin: string };

/**
 * Where a surface goes next to what it belongs to. It is pinned by the edge that touches the
 * selection, so a growing answer grows away from the text and never covers it.
 */
export function spotNear(anchor: Rect, width: number, wantedHeight: number, view: { width: number; height: number }): Spot {
  const middle = (anchor.left + anchor.right) / 2;
  const left = Math.max(EDGE, Math.min(middle - width / 2, view.width - width - EDGE));
  const originX = Math.max(20, Math.min(middle - left, width - 20));
  const above = anchor.top - GAP - EDGE;
  const below = view.height - anchor.bottom - GAP - EDGE;
  const goesAbove = above >= wantedHeight || above >= below;
  const room = goesAbove ? above : below;
  // A selection taller than the screen leaves no room on either side: stand over it instead.
  if (room < Math.min(wantedHeight, 160)) return { left, bottom: EDGE, maxHeight: view.height - EDGE * 2, origin: `${originX}px 100%` };
  return goesAbove
    ? { left, bottom: view.height - anchor.top + GAP, maxHeight: room, origin: `${originX}px 100%` }
    : { left, top: anchor.bottom + GAP, maxHeight: room, origin: `${originX}px 0%` };
}

export const viewSize = (): { width: number; height: number } => ({ width: document.documentElement.clientWidth || innerWidth, height: innerHeight });
