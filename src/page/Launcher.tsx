import { useRef, type JSX, type RefObject } from "react";
import type { Corner } from "../core/messages";
import { cn } from "../ui/cn";
import { Shuka, type Mood } from "../ui/Shuka";
import { useFlight } from "./use-flight";
import { useGaze } from "./use-gaze";

const PLACE: Record<Corner, string> = { "bottom-right": "right-4 bottom-4", "bottom-left": "bottom-4 left-4", "top-right": "top-4 right-4", "top-left": "top-4 left-4" };

type LauncherProps = {
  button: RefObject<HTMLButtonElement | null>;
  corner: Corner;
  arrive: boolean;
  calm: boolean;
  open: boolean;
  mood: Mood;
  onClick: (byKeyboard: boolean) => void;
  onLift: () => void;
  onMove: (corner: Corner) => void;
};

export function Launcher({ button, corner, arrive, calm, open, mood, onClick, onLift, onMove }: LauncherProps): JSX.Element {
  const body = useRef<HTMLSpanElement>(null);
  // Weight on the branch: a small press down, then up.
  const land = (): void => void body.current?.animate([{ transform: "scale(1.04, 0.92)" }, { transform: "scale(0.99, 1.02)", offset: 0.55 }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  const { stage, heading, handlers } = useFlight({ button, corner, arrive, calm, onLift, onDrop: onMove, onLand: land });
  const isPerched = stage === "perched";
  const pose = useGaze(button, corner, isPerched);

  return (
    <button
      ref={button}
      type="button"
      aria-label={open ? "Close Shuka's menu" : "Shuka"}
      aria-expanded={open}
      title={isPerched && !open ? "Click for the menu. Hold the right button to move Shuka." : undefined}
      onClick={(event) => onClick(event.detail === 0)}
      {...handlers}
      className={cn(
        "group fixed size-16 touch-manipulation rounded-full",
        PLACE[corner],
        stage === "held" && "cursor-grabbing",
      )}
    >
      {/* Hover and press belong here: on the button they would shrink the distance it is carried. */}
      <span ref={body} className="block origin-bottom transition-[translate,scale] duration-150 ease-out group-hover:-translate-y-0.5 group-active:scale-96 calm:transition-none calm:group-hover:translate-y-0 calm:group-active:scale-100">
        <Shuka size={64} pose={isPerched ? pose : heading} mood={isPerched ? mood : "flying"} className="halo" />
      </span>
    </button>
  );
}
