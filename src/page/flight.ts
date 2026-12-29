import type { Corner } from "../core/messages";

export type Point = { x: number; y: number };
type Size = { width: number; height: number };

export const BIRD = 64;
/** How far ahead a throw is read, in ms: a flick reaches the corner it points at. */
const THROW_MS = 180;
const TILT = 16;

const between = (low: number, value: number, high: number): number => Math.max(low, Math.min(value, high));
export const isTop = (corner: Corner): boolean => corner.startsWith("top");
export const isLeft = (corner: Corner): boolean => corner.endsWith("left");

/** The corner Shuka goes to when let go at `at` (its middle) while moving at `velocity` (px per ms). */
export function cornerFor(at: Point, velocity: Point, view: Size): Corner {
  const x = at.x + velocity.x * THROW_MS;
  const y = at.y + velocity.y * THROW_MS;
  return `${y < view.height / 2 ? "top" : "bottom"}-${x < view.width / 2 ? "left" : "right"}`;
}

/** Keeps all of Shuka on the screen. */
export const inView = ({ x, y }: Point, view: Size): Point => ({ x: between(0, x, view.width - BIRD), y: between(0, y, view.height - BIRD) });

/** Leans into the direction of travel. */
export const tiltFor = (speed: number): number => between(-TILT, speed * 14, TILT);

/**
 * A curve that leaves with the speed Shuka already has and comes down onto the corner from above.
 * Points are measured from the corner, so the last one is always 0, 0.
 */
export function flightPath(from: Point, velocity: Point, corner: Point, view: Size): { points: (Point & { tilt: number })[]; ms: number } {
  const start = { x: from.x - corner.x, y: from.y - corner.y };
  const ms = Math.round(between(420, 420 + Math.hypot(start.x, start.y) * 0.5, 950));
  const edges = { left: Math.min(0, from.x), top: Math.min(0, from.y), right: Math.max(view.width - BIRD, from.x), bottom: Math.max(view.height - BIRD, from.y) };
  const leave = {
    x: between(edges.left, from.x + (velocity.x * ms) / 3, edges.right) - corner.x,
    y: between(edges.top, from.y + (velocity.y * ms) / 3, edges.bottom) - corner.y,
  };
  const approach = { x: 0, y: -Math.min(44, corner.y) };
  const steps = 16;
  const points = Array.from({ length: steps + 1 }, (_, step) => {
    const t = step / steps;
    const rest = 1 - t;
    const on = (a: number, b: number, c: number): number => rest ** 3 * a + 3 * rest ** 2 * t * b + 3 * rest * t ** 2 * c;
    const speed = (3 * rest ** 2 * (leave.x - start.x) + 6 * rest * t * (approach.x - leave.x) + 3 * t ** 2 * -approach.x) / ms;
    return { x: on(start.x, leave.x, approach.x), y: on(start.y, leave.y, approach.y), tilt: tiltFor(speed) };
  });
  return { points, ms };
}
