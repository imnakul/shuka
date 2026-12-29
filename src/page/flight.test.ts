import { describe, expect, it } from "vitest";
import { cornerFor, flightPath, inView, tiltFor } from "./flight";

const view = { width: 1000, height: 800 };
const still = { x: 0, y: 0 };

describe("cornerFor", () => {
  it("picks the nearest corner", () => {
    expect(cornerFor({ x: 100, y: 100 }, still, view)).toBe("top-left");
    expect(cornerFor({ x: 900, y: 100 }, still, view)).toBe("top-right");
    expect(cornerFor({ x: 100, y: 700 }, still, view)).toBe("bottom-left");
    expect(cornerFor({ x: 501, y: 401 }, still, view)).toBe("bottom-right");
  });
  it("follows a throw past the middle", () => {
    expect(cornerFor({ x: 600, y: 700 }, { x: -1.5, y: 0 }, view)).toBe("bottom-left");
  });
});

it("keeps all of Shuka on the screen", () => {
  expect(inView({ x: -50, y: 900 }, view)).toEqual({ x: 0, y: 736 });
});

describe("flightPath", () => {
  const corner = { x: 920, y: 720 };
  it("starts where Shuka was let go and ends upright in the corner", () => {
    const { points } = flightPath({ x: 400, y: 300 }, still, corner, view);
    expect(points[0]).toMatchObject({ x: -520, y: -420 });
    expect(points.at(-1)?.x).toBeCloseTo(0);
    expect(points.at(-1)?.y).toBeCloseTo(0);
    expect(points.at(-1)?.tilt).toBeCloseTo(0);
  });
  it("keeps the speed of a throw, without leaving the screen", () => {
    const { points, ms } = flightPath({ x: 400, y: 300 }, { x: -0.5, y: -9 }, corner, view);
    const [first, second] = points;
    expect(((second?.x ?? 0) - (first?.x ?? 0)) / (ms / 16)).toBeLessThan(-0.3);
    expect(Math.min(...points.map(({ y }) => y + corner.y))).toBeGreaterThanOrEqual(0);
  });
  it("takes longer for a longer way, within limits", () => {
    expect(flightPath({ x: 900, y: 700 }, still, corner, view).ms).toBeLessThan(450);
    expect(flightPath({ x: 0, y: 0 }, still, { x: 5_000, y: 720 }, view).ms).toBe(950);
  });
});

it("never leans too far", () => expect([tiltFor(9), tiltFor(-9), tiltFor(0)]).toEqual([16, -16, 0]));
