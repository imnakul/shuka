import { useEffect, useLayoutEffect, useRef, useState, type JSX, type RefObject } from "react";
import { Shuka, type Mood, type Pose } from "../ui/Shuka";

const REACH = 260;

/** Shuka looks towards the pointer when it is near, and towards the page the rest of the time. */
function usePointerPose(button: RefObject<HTMLButtonElement | null>): Pose {
  const [pose, setPose] = useState<Pose>("slightly-left");
  useEffect(() => {
    let frame = 0;
    const look = (event: PointerEvent): void => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = button.current?.getBoundingClientRect();
        if (box === undefined) return;
        const x = event.clientX - (box.left + box.width / 2);
        const y = event.clientY - (box.top + box.height / 2);
        const near = Math.hypot(x, y) < REACH;
        setPose(!near ? "slightly-left" : x < -110 ? "left" : x < -32 ? "slightly-left" : x <= 32 ? "front" : "slightly-right");
      });
    };
    addEventListener("pointermove", look, { passive: true });
    return () => { removeEventListener("pointermove", look); cancelAnimationFrame(frame); };
  }, [button]);
  return pose;
}

const FLIGHT_MS = 950;

type LauncherProps = { button: RefObject<HTMLButtonElement | null>; arrive: boolean; calm: boolean; open: boolean; mood: Mood; onClick: (byKeyboard: boolean) => void };

export function Launcher({ button, arrive, calm, open, mood, onClick }: LauncherProps): JSX.Element {
  const body = useRef<HTMLSpanElement>(null);
  const pose = usePointerPose(button);
  const [flying, setFlying] = useState(arrive && !calm);

  useLayoutEffect(() => {
    const bird = body.current;
    if (!flying || bird === null) return;
    const flight = bird.animate(
      [
        { transform: "translate(150px, -330px) rotate(14deg)", offset: 0 },
        { transform: "translate(34px, -150px) rotate(9deg)", offset: 0.4 },
        { transform: "translate(-12px, -34px) rotate(-3deg)", offset: 0.78 },
        { transform: "translate(0, 0) rotate(0deg)", offset: 1 },
      ],
      { duration: FLIGHT_MS, easing: "cubic-bezier(0.3, 0.6, 0.35, 1)", fill: "backwards" },
    );
    flight.onfinish = () => {
      setFlying(false);
      // Weight on the branch: a small press down, then up.
      bird.animate([{ transform: "scale(1.04, 0.92)" }, { transform: "scale(0.99, 1.02)", offset: 0.55 }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    };
    return () => flight.cancel();
  }, [flying]);

  return (
    <button
      ref={button}
      type="button"
      aria-label={open ? "Close Shuka's menu" : "Shuka"}
      aria-expanded={open}
      onClick={(event) => onClick(event.detail === 0)}
      className="fixed right-4 bottom-4 size-16 rounded-full transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-96 calm:transition-none calm:hover:translate-y-0 calm:active:scale-100"
    >
      <span ref={body} className="block origin-bottom">
        <Shuka size={64} pose={flying ? "left" : pose} mood={flying ? "flying" : mood} className="halo" />
      </span>
    </button>
  );
}
