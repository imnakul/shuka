import { expect, it } from "vitest";
import { gazeAt } from "./use-gaze";

it("turns the head towards the pointer, however far it is", () => {
  expect([{ x: -1_500, y: -100 }, { x: -500, y: -600 }, { x: 10, y: -900 }, { x: 300, y: -400 }, { x: 900, y: 0 }].map((at) => gazeAt(at).pose)).toEqual(["left", "slightly-left", "front", "slightly-right", "right"]);
});
it("looks straight ahead when the pointer is on Shuka", () => expect(gazeAt({ x: 20, y: 5 }).pose).toBe("front"));
it("keeps the pupils inside the eyes", () => {
  const { pupil } = gazeAt({ x: -3_000, y: -2_000 });
  expect(Math.hypot(pupil.x, pupil.y)).toBeCloseTo(2.4);
  expect(pupil.x).toBeLessThan(0);
  expect(Math.hypot(gazeAt({ x: 5, y: 0 }).pupil.x)).toBeLessThan(0.5);
});
