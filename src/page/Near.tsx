import { useLayoutEffect, useRef, useState, type JSX, type ReactNode } from "react";
import { spotNear, viewSize, type Rect, type Spot } from "./place";

/** Puts its content next to a selection, or by Shuka when there is none. */
export function Near({ anchor, wantedHeight, children }: { anchor: Rect | undefined; wantedHeight: number; children: ReactNode }): JSX.Element {
  const box = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Spot>();
  useLayoutEffect(() => {
    if (anchor === undefined) return;
    const place = (): void => setSpot(spotNear(anchor, box.current?.offsetWidth ?? 0, wantedHeight, viewSize()));
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [anchor, wantedHeight]);
  const size = "fixed flex max-w-window flex-col *:min-h-0 *:overflow-y-auto";
  if (anchor === undefined) return <div className={`${size} right-5 bottom-24 max-h-above-shuka *:origin-bottom-right`}>{children}</div>;
  return (
    <div ref={box} className={size} style={spot === undefined ? { visibility: "hidden", left: 0, top: 0 } : { left: spot.left, top: spot.top, bottom: spot.bottom, maxHeight: spot.maxHeight, ["--origin" as string]: spot.origin }}>
      {children}
    </div>
  );
}
