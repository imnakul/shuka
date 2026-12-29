import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import type { Corner } from "../core/messages";
import { BIRD, cornerFor, flightPath, inView, isLeft, isTop, tiltFor, type Point } from "./flight";
import { viewSize } from "./place";

/** The buttons that carry, each with its place in `event.buttons`. */
const LEFT = { button: 0, mask: 1 };
const RIGHT = { button: 2, mask: 2 };
/** A right press becomes a hold after this long. Either one does as soon as the pointer moves this far. */
const HOLD_MS = 160;
const HOLD_PX = 4;
const STILL: Point = { x: 0, y: 0 };

type Held = { pointer: number; mask: number; start: Point; at: Point; timer: ReturnType<typeof setTimeout> | undefined; carry?: { grab: Point; rest: Point; now: Point; velocity: Point; time: number; frame: number } };
type Flight = {
  stage: "perched" | "held" | "flying";
  heading: "left" | "right";
  handlers: { onPointerDown: (event: PointerEvent) => void; onPointerMove: (event: PointerEvent) => void; onPointerUp: () => void; onLostPointerCapture: () => void; onClickCapture: (event: MouseEvent) => void };
};
type FlightOptions = { button: RefObject<HTMLButtonElement | null>; corner: Corner; arrive: boolean; calm: boolean; onLift: () => void; onDrop: (corner: Corner) => void; onLand: () => void };

/** Its top left corner, whatever the tilt. */
const spotOf = (bird: Element): Point => {
  const box = bird.getBoundingClientRect();
  return { x: box.left + (box.width - BIRD) / 2, y: box.top + (box.height - BIRD) / 2 };
};
const put = (bird: HTMLElement, transform: string): void => { bird.style.transform = transform; };
const quiet = (event: Event): void => { event.preventDefault(); event.stopPropagation(); };

/** Press and move, or hold the right button, to carry Shuka. Let go anywhere and it flies to a corner. It can be caught again on the way. */
export function useFlight({ button, corner, arrive, calm, onLift, onDrop, onLand }: FlightOptions): Flight {
  const [stage, setStage] = useState<Flight["stage"]>(arrive && !calm ? "flying" : "perched");
  const [heading, setHeading] = useState<Flight["heading"]>(isLeft(corner) ? "right" : "left");
  const held = useRef<Held>(undefined);
  const flight = useRef<Animation>(undefined);
  /** Letting go after a carry is a click for the browser, but not for the user. */
  const wasCarried = useRef(false);
  const takeOff = useRef<{ from: Point; velocity: Point }>(undefined);

  const fly = useEffectEvent((): void => {
    const bird = button.current;
    if (bird === null) return;
    put(bird, "");
    const rest = spotOf(bird);
    const outward = isLeft(corner) ? -1 : 1;
    // The first arrival comes in from outside the window.
    const { from, velocity } = takeOff.current ?? { from: { x: rest.x + outward * 150, y: rest.y + (isTop(corner) ? -150 : -330) }, velocity: { x: outward * -0.3, y: 0.2 } };
    const { points, ms } = flightPath(from, velocity, rest, viewSize());
    const frames = points.map(({ x, y, tilt }) => ({ transform: `translate(${x}px, ${y}px) rotate(${tilt}deg)` }));
    const going = bird.animate(frames, { duration: ms, fill: "backwards" });
    going.onfinish = () => { setStage("perched"); onLand(); };
    flight.current = going;
  });
  useLayoutEffect(() => {
    if (stage !== "flying") return;
    fly();
    return () => flight.current?.cancel();
  }, [stage]);

  const letMenuBack = useRef<() => void>(undefined);
  const forget = (): void => {
    const hold = held.current;
    held.current = undefined;
    if (hold === undefined) return;
    clearTimeout(hold.timer);
    if (hold.carry !== undefined) cancelAnimationFrame(hold.carry.frame);
    // The browser's own menu comes on press or on release, depending on the system. Both belong to this gesture.
    setTimeout(() => letMenuBack.current?.(), 100);
  };
  const onLeave = useEffectEvent(forget);
  useEffect(() => () => onLeave(), []);

  const lift = (): void => {
    const bird = button.current;
    const hold = held.current;
    if (bird === null || hold === undefined || hold.carry !== undefined) return;
    clearTimeout(hold.timer);
    const now = spotOf(bird);
    flight.current?.cancel();
    put(bird, "");
    const rest = spotOf(bird);
    const carry = { grab: { x: hold.start.x - now.x, y: hold.start.y - now.y }, rest, now, velocity: STILL, time: performance.now(), frame: 0 };
    hold.carry = carry;
    wasCarried.current = true;
    const move = (time: number): void => {
      const next = inView({ x: hold.at.x - carry.grab.x, y: hold.at.y - carry.grab.y }, viewSize());
      const passed = Math.max(1, time - carry.time);
      // Smoothed over a few frames, so it doesn't twitch and a throw is read well.
      const share = 1 - Math.exp(-passed / 50);
      const blend = (old: number, distance: number): number => old + (distance / passed - old) * share;
      carry.velocity = { x: blend(carry.velocity.x, next.x - carry.now.x), y: blend(carry.velocity.y, next.y - carry.now.y) };
      carry.now = next;
      carry.time = time;
      if (Math.abs(carry.velocity.x) > 0.12) setHeading(carry.velocity.x < 0 ? "left" : "right");
      put(bird, `translate(${next.x - rest.x}px, ${next.y - rest.y}px) rotate(${calm ? 0 : tiltFor(carry.velocity.x)}deg)`);
      carry.frame = requestAnimationFrame(move);
    };
    put(bird, `translate(${now.x - rest.x}px, ${now.y - rest.y}px)`);
    carry.frame = requestAnimationFrame(move);
    setStage("held");
    onLift();
  };

  const drop = (): void => {
    const carry = held.current?.carry;
    forget();
    if (carry === undefined) return;
    const view = viewSize();
    const middle = { x: carry.now.x + BIRD / 2, y: carry.now.y + BIRD / 2 };
    const next = cornerFor(middle, carry.velocity, view);
    takeOff.current = { from: carry.now, velocity: carry.velocity };
    setHeading(isLeft(next) ? "left" : "right");
    onDrop(next);
    if (calm && button.current !== null) put(button.current, "");
    setStage(calm ? "perched" : "flying");
  };

  return {
    stage,
    heading,
    handlers: {
      onPointerDown: (event) => {
        const pressed = [LEFT, RIGHT].find(({ button: number }) => number === event.button);
        if (pressed === undefined || held.current !== undefined) return;
        wasCarried.current = false;
        letMenuBack.current?.();
        if (pressed === RIGHT) {
          addEventListener("contextmenu", quiet, { capture: true });
          letMenuBack.current = () => { if (held.current === undefined) removeEventListener("contextmenu", quiet, { capture: true }); };
        }
        const at = { x: event.clientX, y: event.clientY };
        held.current = { pointer: event.pointerId, mask: pressed.mask, start: at, at, timer: pressed === RIGHT ? setTimeout(lift, HOLD_MS) : undefined };
        event.currentTarget.setPointerCapture(event.pointerId);
        if (stage === "flying") lift();
      },
      onPointerMove: (event) => {
        const hold = held.current;
        if (hold === undefined || event.pointerId !== hold.pointer) return;
        // Another button is still down, but the one that carries is not.
        if ((event.buttons & hold.mask) === 0) return drop();
        hold.at = { x: event.clientX, y: event.clientY };
        if (Math.hypot(hold.at.x - hold.start.x, hold.at.y - hold.start.y) > HOLD_PX) lift();
      },
      onPointerUp: drop,
      onLostPointerCapture: drop,
      onClickCapture: (event) => {
        // The keyboard's click has no count, and never ends a carry.
        if (wasCarried.current && event.detail !== 0) event.stopPropagation();
        wasCarried.current = false;
      },
    },
  };
}
