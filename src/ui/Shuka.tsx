import { useEffect, useState, type CSSProperties, type JSX } from "react";
import { HEAD_ART, POSE_ART, POSES, type Pose } from "./shuka-art";
import { cn } from "./cn";

export type { Pose };
export type Mood = "calm" | "thinking" | "talking" | "flying";

/** Where the lower beak hinges, and which way it opens, in each drawing's own coordinates. */
const BEAK: Record<Pose, { hinge: string; open: string }> = {
  left: { hinge: "70px 42px", open: "9deg" },
  "slightly-left": { hinge: "60px 42px", open: "6deg" },
  front: { hinge: "50px 42px", open: "0deg" },
  "slightly-right": { hinge: "60px 42px", open: "6deg" },
  right: { hinge: "70px 42px", open: "9deg" },
};

/** Turns one drawing at a time, so changing direction looks like turning and not like a swap. */
function useTurn(target: Pose): Pose {
  const [pose, setPose] = useState(target);
  useEffect(() => {
    if (pose === target) return;
    const step = Math.sign(POSES.indexOf(target) - POSES.indexOf(pose));
    const timer = setTimeout(() => setPose(POSES[POSES.indexOf(pose) + step] ?? target), 55);
    return () => clearTimeout(timer);
  }, [pose, target]);
  return pose;
}

function useBlink(on: boolean): boolean {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setClosed(!closed), closed ? 110 : 2_600 + Math.random() * 3_200);
    return () => clearTimeout(timer);
  }, [on, closed]);
  return on && closed;
}

type ShukaProps = { size: number; pose?: Pose; mood?: Mood; className?: string };

/** The parrot. Always decoration: put the words next to it. */
export function Shuka({ size, pose: target = "front", mood = "calm", className }: ShukaProps): JSX.Element {
  const pose = useTurn(target);
  const blink = useBlink(mood !== "flying");
  const beak = BEAK[pose];
  return (
    <svg
      viewBox="0 0 128 128"
      width={size}
      height={size}
      aria-hidden="true"
      data-mood={mood}
      data-pose={pose}
      data-blink={blink || undefined}
      className={cn("shuka shrink-0", className)}
      style={{ "--hinge": beak.hinge, "--open": beak.open } as CSSProperties}
    >
      {POSE_ART[pose]}
    </svg>
  );
}

/** Head only, for places under 32px. */
export function ShukaHead({ size = 24, className }: { size?: number; className?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 128 128" width={size} height={size} aria-hidden="true" className={cn("block shrink-0", className)}>
      {HEAD_ART}
    </svg>
  );
}
