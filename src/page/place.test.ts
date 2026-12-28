import { describe, expect, it } from "vitest";
import { spotNear } from "./place";
import { forShadowRoot } from "./styles";

const view = { width: 1000, height: 800 };

describe("spotNear", () => {
  it("prefers above, and grows away from the text", () => {
    const spot = spotNear({ left: 400, right: 600, top: 500, bottom: 520 }, 400, 260, view);
    expect(spot).toMatchObject({ left: 300, bottom: 310, origin: "200px 100%" });
  });
  it("goes below near the top", () => {
    expect(spotNear({ left: 400, right: 600, top: 60, bottom: 80 }, 400, 260, view)).toMatchObject({ top: 90 });
  });
  it.each([[0, 10, 12], [980, 1000, 588]])("stays on screen at the edges (%i–%i)", (left, right, expected) => {
    expect(spotNear({ left, right, top: 500, bottom: 520 }, 400, 260, view).left).toBe(expected);
  });
  it("stands over a selection taller than the screen", () => {
    expect(spotNear({ left: 0, right: 900, top: -50, bottom: 900 }, 400, 260, view)).toMatchObject({ bottom: 12, maxHeight: 776 });
  });
});

it("gives Tailwind's variables plain starting values", () => {
  const css = forShadowRoot('@property --tw-x{syntax:"*";inherits:false;initial-value:0}@property --tw-y{syntax:"*";inherits:false}.a{top:0}');
  expect(css).toBe("@layer properties{*,::before,::after{--tw-x:0}}.a{top:0}");
});
