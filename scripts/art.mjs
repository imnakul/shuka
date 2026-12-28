// Turns the parrot drawings in docs/mascot/source into the React artwork in src/ui/shuka-art.tsx.
import { readFileSync, writeFileSync } from "node:fs";

const from = new URL("../docs/mascot/source/", import.meta.url);
const POSES = ["left", "slightly-left", "front", "slightly-right", "right"];

const toJsx = (svg) =>
  svg
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/\s+inkscape:\w+="[^"]*"/g, "")
    .replace(/id="([\w-]+)"/g, 'className="shuka-$1"')
    .replace(/ opacity="0"/g, "")
    .replace(/stroke-(\w)(\w+)=/g, (_, a, b) => `stroke${a.toUpperCase()}${b}=`)
    .replace(/Z{2,}"/g, 'Z"')
    .trim();

const poses = POSES.map((pose) => `  "${pose}": (\n    <>\n${toJsx(readFileSync(new URL(`shuka-${pose}.svg`, from), "utf8"))}\n    </>\n  ),`).join("\n");
const head = toJsx(readFileSync(new URL("shuka-head.svg", from), "utf8"));
writeFileSync(
  new URL("../src/ui/shuka-art.tsx", import.meta.url),
  `// Made by \`npm run art\` from docs/mascot/source. Do not edit by hand.
import type { ReactNode } from "react";

export const POSES = ${JSON.stringify(POSES)} as const;
export type Pose = (typeof POSES)[number];

export const POSE_ART: Record<Pose, ReactNode> = {
${poses}
};

export const HEAD_ART: ReactNode = (
  <>
${head}
  </>
);
`,
);
