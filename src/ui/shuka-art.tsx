// Made by `npm run art` from docs/mascot/source. Do not edit by hand.
import type { ReactNode } from "react";

export const POSES = ["left","slightly-left","front","slightly-right","right"] as const;
export type Pose = (typeof POSES)[number];

export const POSE_ART: Record<Pose, ReactNode> = {
  "left": (
    <>
<g transform="scale(1.28) translate(100 0) scale(-1 1)">
    <g className="shuka-tail">
      <path fill="#174338" d="M31 52Q22 68 5 86Q18 88 32 83L23 96Q50 93 64 66Z"/>
    </g>
    <g className="shuka-body">
      <path fill="#83BF75" d="M20 39L80 36C83 69 72 82 50 82C27 82 17 68 20 39Z"/><path fill="#D0EFB1" d="M78 48Q72 84 40 82Q57 68 36 40Z"/>
    </g>
    <g className="shuka-head">
      <path fill="#83BF75" d="M20 39Q20 16 42 13L56 12L56 5Q79 10 80 36L79.8 39L20 40Z"/><path fill="#D0EFB1" d="M36 40Q37 17 62 20Q82 22 78 48l0 1L36 41Z"/>
    </g>
    <g className="shuka-crest">
      <path fill="#83BF75" d="M42 13L34 4Q48 4 56 12L56 5Q65 7 70 13L62 16L42 15Z"/>
    </g>
    <g className="shuka-wing">
      <g transform="translate(-1 0) scale(0.97 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g>
    </g>
    <g className="shuka-eye-white">
      <circle cx="58" cy="34" r="6" fill="#fff"/>
    </g>
    <g className="shuka-pupil">
      <circle cx="58" cy="34" r="6.2" fill="#102D24"/><circle cx="56" cy="32" r="2" fill="white"/>
    </g>
    <g className="shuka-eyelid">
      <circle cx="58" cy="34" r="6.6" fill="#D0EFB1"/><path d="M53 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/>
    </g>
    <g className="shuka-cheek">
      <ellipse cx="56" cy="46" rx="6" ry="3" fill="#FFAC79"/>
    </g>
    <g className="shuka-beak-bottom">
      <path fill="#EF743D" d="M70 42Q86 40 81 58Q72 58 70 42Z"/>
    </g>
    <g className="shuka-beak-top">
      <path fill="#FFB347" d="M69 42Q71 26 85 34Q97 41 88 54Q86 44 69 42Z"/>
    </g>
  </g>
  <g transform="scale(1.28)">
    <g className="shuka-feet">
      <path d="M45 81L42 86M58 81L56 86" stroke="#D98737" strokeWidth="5" strokeLinecap="round"/>
    </g>
  </g>
    </>
  ),
  "slightly-left": (
    <>
<g transform="scale(1.28) translate(100 0) scale(-1 1)">
    <g className="shuka-tail">
      <path fill="#174338" d="M30 57Q28 72 16 90L34 85L29 96Q54 92 61 68Z"/>
    </g>
    <g className="shuka-body">
      <path fill="#83BF75" d="M20 39L80 36C83 69 72 82 50 82C27 82 17 68 20 39Z"/><path fill="#D0EFB1" d="M78 40Q80 82 51 82Q30 79 30 40Z"/>
    </g>
    <g className="shuka-head">
      <path fill="#83BF75" d="M20 39Q20 16 42 13L56 12L56 5Q79 10 80 36L79.8 39L20 40Z"/><path fill="#D0EFB1" d="M30 40C30 14 77 12 78 40l0 1L30 41Z"/>
    </g>
    <g className="shuka-crest">
      <path fill="#83BF75" d="M42 13L34 4Q48 4 56 12L56 5Q65 7 70 13L62 16L42 15Z"/>
    </g>
    <g className="shuka-wing">
      <g transform="translate(87 0) scale(-0.27 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g><g transform="translate(3 0) scale(0.72 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g>
    </g>
    <g className="shuka-eye-white">
      <circle cx="46" cy="34" r="6" fill="#fff"/><circle cx="72" cy="34" r="6" fill="#fff"/>
    </g>
    <g className="shuka-pupil">
      <circle cx="46" cy="34" r="6.2" fill="#102D24"/><circle cx="44" cy="32" r="2" fill="white"/><circle cx="72" cy="34" r="6.2" fill="#102D24"/><circle cx="70" cy="32" r="2" fill="white"/>
    </g>
    <g className="shuka-eyelid">
      <circle cx="46" cy="34" r="6.6" fill="#D0EFB1"/><path d="M41 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/><circle cx="72" cy="34" r="6.6" fill="#83BF75"/><path d="M67 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/>
    </g>
    <g className="shuka-cheek">
      <ellipse cx="43" cy="46" rx="6" ry="3" fill="#FFAC79"/>
    </g>
    <g className="shuka-beak-bottom">
      <path fill="#EF743D" d="M54 42Q61 61 66 56L68 42Z"/>
    </g>
    <g className="shuka-beak-top">
      <path fill="#FFB347" d="M52 43C52 31 70 30 70 51Q63 43 52 43Z"/>
    </g>
  </g>
  <g transform="scale(1.28)">
    <g className="shuka-feet">
      <path d="M45 81L42 86M58 81L56 86" stroke="#D98737" strokeWidth="5" strokeLinecap="round"/>
    </g>
  </g>
    </>
  ),
  "front": (
    <>
<g transform="scale(1.28)">
    <g className="shuka-tail">
      <path fill="#174338" d="M35 70L40 95L50 91L59 96L65 70Z"/>
    </g>
    <g className="shuka-body">
      <path fill="#83BF75" d="M20 39L80 36C83 69 72 82 50 82C27 82 17 68 20 39Z"/><path fill="#D0EFB1" d="M75 40Q75 82 50 82Q25 82 25 40Z"/>
    </g>
    <g className="shuka-head">
      <path fill="#83BF75" d="M20 39Q20 16 42 13L56 12L56 5Q79 10 80 36L79.8 39L20 40Z"/><path fill="#D0EFB1" d="M25 40C25 13 75 13 75 40l0 1L25 41Z"/>
    </g>
    <g className="shuka-crest">
      <path fill="#83BF75" d="M42 13L34 4Q48 4 56 12L56 5Q65 7 70 13L62 16L42 15Z"/>
    </g>
    <g className="shuka-wing">
      <g transform="translate(6 0) scale(0.44 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g><g transform="translate(94 0) scale(-0.44 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g>
    </g>
    <g className="shuka-eye-white">
      <circle cx="36" cy="34" r="6" fill="#fff"/><circle cx="64" cy="34" r="6" fill="#fff"/>
    </g>
    <g className="shuka-pupil">
      <circle cx="36" cy="34" r="6.2" fill="#102D24"/><circle cx="38" cy="32" r="2" fill="white"/><circle cx="64" cy="34" r="6.2" fill="#102D24"/><circle cx="66" cy="32" r="2" fill="white"/>
    </g>
    <g className="shuka-eyelid">
      <circle cx="36" cy="34" r="6.6" fill="#D0EFB1"/><path d="M31 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/><circle cx="64" cy="34" r="6.6" fill="#D0EFB1"/><path d="M59 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/>
    </g>
    <g className="shuka-cheek">
      <ellipse cx="33" cy="46" rx="6" ry="3" fill="#FFAC79"/><ellipse cx="67" cy="46" rx="6" ry="3" fill="#FFAC79"/>
    </g>
    <g className="shuka-beak-bottom">
      <path fill="#EF743D" d="M42 42Q50 72 58 42Z"/>
    </g>
    <g className="shuka-beak-top">
      <path fill="#FFB347" d="M40 42C40 27 60 27 60 42Q54 43 50 51Q46 43 40 42Z"/>
    </g>
  </g>
  <g transform="scale(1.28)">
    <g className="shuka-feet">
      <path d="M45 81L42 86M58 81L56 86" stroke="#D98737" strokeWidth="5" strokeLinecap="round"/>
    </g>
  </g>
    </>
  ),
  "slightly-right": (
    <>
<g transform="scale(1.28)">
    <g className="shuka-tail">
      <path fill="#174338" d="M30 57Q28 72 16 90L34 85L29 96Q54 92 61 68Z"/>
    </g>
    <g className="shuka-body">
      <path fill="#83BF75" d="M20 39L80 36C83 69 72 82 50 82C27 82 17 68 20 39Z"/><path fill="#D0EFB1" d="M78 40Q80 82 51 82Q30 79 30 40Z"/>
    </g>
    <g className="shuka-head">
      <path fill="#83BF75" d="M20 39Q20 16 42 13L56 12L56 5Q79 10 80 36L79.8 39L20 40Z"/><path fill="#D0EFB1" d="M30 40C30 14 77 12 78 40l0 1L30 41Z"/>
    </g>
    <g className="shuka-crest">
      <path fill="#83BF75" d="M42 13L34 4Q48 4 56 12L56 5Q65 7 70 13L62 16L42 15Z"/>
    </g>
    <g className="shuka-wing">
      <g transform="translate(87 0) scale(-0.27 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g><g transform="translate(3 0) scale(0.72 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g>
    </g>
    <g className="shuka-eye-white">
      <circle cx="46" cy="34" r="6" fill="#fff"/><circle cx="72" cy="34" r="6" fill="#fff"/>
    </g>
    <g className="shuka-pupil">
      <circle cx="46" cy="34" r="6.2" fill="#102D24"/><circle cx="48" cy="32" r="2" fill="white"/><circle cx="72" cy="34" r="6.2" fill="#102D24"/><circle cx="74" cy="32" r="2" fill="white"/>
    </g>
    <g className="shuka-eyelid">
      <circle cx="46" cy="34" r="6.6" fill="#D0EFB1"/><path d="M41 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/><circle cx="72" cy="34" r="6.6" fill="#83BF75"/><path d="M67 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/>
    </g>
    <g className="shuka-cheek">
      <ellipse cx="43" cy="46" rx="6" ry="3" fill="#FFAC79"/>
    </g>
    <g className="shuka-beak-bottom">
      <path fill="#EF743D" d="M54 42Q61 61 66 56L68 42Z"/>
    </g>
    <g className="shuka-beak-top">
      <path fill="#FFB347" d="M52 43C52 31 70 30 70 51Q63 43 52 43Z"/>
    </g>
  </g>
  <g transform="scale(1.28)">
    <g className="shuka-feet">
      <path d="M45 81L42 86M58 81L56 86" stroke="#D98737" strokeWidth="5" strokeLinecap="round"/>
    </g>
  </g>
    </>
  ),
  "right": (
    <>
<g transform="scale(1.28)">
    <g className="shuka-tail">
      <path fill="#174338" d="M31 52Q22 68 5 86Q18 88 32 83L23 96Q50 93 64 66Z"/>
    </g>
    <g className="shuka-body">
      <path fill="#83BF75" d="M20 39L80 36C83 69 72 82 50 82C27 82 17 68 20 39Z"/><path fill="#D0EFB1" d="M78 48Q72 84 40 82Q57 68 36 40Z"/>
    </g>
    <g className="shuka-head">
      <path fill="#83BF75" d="M20 39Q20 16 42 13L56 12L56 5Q79 10 80 36L79.8 39L20 40Z"/><path fill="#D0EFB1" d="M36 40Q37 17 62 20Q82 22 78 48l0 1L36 41Z"/>
    </g>
    <g className="shuka-crest">
      <path fill="#83BF75" d="M42 13L34 4Q48 4 56 12L56 5Q65 7 70 13L62 16L42 15Z"/>
    </g>
    <g className="shuka-wing">
      <g transform="translate(-1 0) scale(0.97 1)"><path fill="#24644C" d="M10 75Q22 68 27 47C33 29 62 36 54 57Q43 81 10 75Z"/><path fill="#519D65" d="M21 65Q24 60 27 47C32 31 54 35 54 49Q44 66 21 65Z"/></g>
    </g>
    <g className="shuka-eye-white">
      <circle cx="58" cy="34" r="6" fill="#fff"/>
    </g>
    <g className="shuka-pupil">
      <circle cx="58" cy="34" r="6.2" fill="#102D24"/><circle cx="60" cy="32" r="2" fill="white"/>
    </g>
    <g className="shuka-eyelid">
      <circle cx="58" cy="34" r="6.6" fill="#D0EFB1"/><path d="M53 34q5 5 10 0" fill="none" stroke="#102D24" strokeWidth="2.5" strokeLinecap="round"/>
    </g>
    <g className="shuka-cheek">
      <ellipse cx="56" cy="46" rx="6" ry="3" fill="#FFAC79"/>
    </g>
    <g className="shuka-beak-bottom">
      <path fill="#EF743D" d="M70 42Q86 40 81 58Q72 58 70 42Z"/>
    </g>
    <g className="shuka-beak-top">
      <path fill="#FFB347" d="M69 42Q71 26 85 34Q97 41 88 54Q86 44 69 42Z"/>
    </g>
  </g>
  <g transform="scale(1.28)">
    <g className="shuka-feet">
      <path d="M45 81L42 86M58 81L56 86" stroke="#D98737" strokeWidth="5" strokeLinecap="round"/>
    </g>
  </g>
    </>
  ),
};

export const HEAD_ART: ReactNode = (
  <>
<g transform="translate(4 4) scale(.9375)">
  <path className="shuka-head" fill="#78BA69" d="M5 70Q5 32 36 23L23 7Q45 7 57 18L57 5Q102 13 102 65Q101 119 56 121Q5 120 5 70Z"/>
  <path fill="#D0EFB1" d="M29 71Q29 32 66 32Q99 32 101 68Q103 110 61 116Q29 113 29 71"/>
  <circle className="shuka-pupil" cx="63" cy="58" r="14" fill="#102D24"/>
  <circle cx="67" cy="54" r="4" fill="#fff"/>
  <ellipse className="shuka-cheek" cx="56" cy="85" rx="12" ry="6" fill="#FF9C63"/>
  <path className="shuka-beak-bottom" fill="#DF602A" d="M85 70Q88 96 104 100L110 69Z"/>
  <path className="shuka-beak-top" fill="#FFB347" d="M83 70Q87 44 108 53Q128 61 119 91Q111 73 83 70"/>
  </g>
  </>
);
