import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { Corner } from "../core/messages";
import type { Pose } from "../ui/Shuka";
import { isLeft, type Point } from "./flight";

/** How far the pupils move inside the eyes, in the drawing's own units. */
const REACH = 2.4;
const NEAR = 40;

/** Where Shuka looks for a pointer this far from its face: which way the head turns, and where the pupils go. */
export function gazeAt({ x, y }: Point): { pose: Pose; pupil: Point } {
  const far = Math.hypot(x, y);
  const side = far < NEAR ? 0 : x / far;
  const pose = side < -0.8 ? "left" : side < -0.3 ? "slightly-left" : side <= 0.3 ? "front" : side <= 0.8 ? "slightly-right" : "right";
  const pull = REACH / Math.max(far, NEAR);
  return { pose, pupil: { x: x * pull, y: y * pull } };
}

/** The eyes follow the pointer anywhere on the page. Without one, Shuka looks towards the page. */
export function useGaze(button: RefObject<HTMLButtonElement | null>, corner: Corner, isPerched: boolean): Pose {
  const home: Pose = isLeft(corner) ? "slightly-right" : "slightly-left";
  const [pose, setPose] = useState<Pose>();
  const pointer = useRef<Point>(undefined);

  const look = useEffectEvent((): void => {
    const bird = button.current;
    if (bird === null || !isPerched) return;
    const box = bird.getBoundingClientRect();
    const gaze = pointer.current === undefined ? undefined : gazeAt({ x: pointer.current.x - (box.left + box.width / 2), y: pointer.current.y - (box.top + box.height * 0.4) });
    setPose(gaze?.pose);
    bird.style.setProperty("--gaze-x", `${gaze?.pupil.x.toFixed(2) ?? 0}px`);
    bird.style.setProperty("--gaze-y", `${gaze?.pupil.y.toFixed(2) ?? 0}px`);
  });
  useEffect(() => {
    let frame = 0;
    const soon = (): void => { if (frame === 0) frame = requestAnimationFrame(() => { frame = 0; look(); }); };
    const follow = (event: PointerEvent): void => { pointer.current = { x: event.clientX, y: event.clientY }; soon(); };
    const leave = (): void => { pointer.current = undefined; soon(); };
    // First in line, so a page that stops these events doesn't stop the eyes.
    addEventListener("pointermove", follow, { passive: true, capture: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", follow, { capture: true });
      document.documentElement.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => { if (isPerched) look(); }, [isPerched, corner]);
  return pose ?? home;
}
