import type { Component, JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import type { IllustrationName } from "~/lib/event-types";

/**
 * The illustrations of the Kompasio team's calendar design
 * (`design/podujatia/` in the architecture notes), shown for events without a
 * picture of their own. "other" is ours: the design has none for "Iné".
 * Decoration only, so screen readers skip them.
 */

const person = (
  cx: number,
  cy: number,
  r: number,
  color: string,
  skin: string,
) => (
  <>
    <circle cx={cx} cy={cy} r={r} fill={skin} />
    <path
      d={`M${cx - r * 1.55} ${cy + r * 4}v-${r * 1.33}a${r * 1.55} ${r * 1.55} 0 0 1 ${r * 3.1} 0v${r * 1.33}z`}
      fill={color}
    />
  </>
);

const SCENES: Record<IllustrationName, () => JSX.Element> = {
  camp: () => (
    <>
      <rect width="280" height="112" fill="#BFE3F7" />
      <circle cx="50" cy="26" r="13" fill="#FAC775" />
      <path d="M0 70L60 34 115 70 175 28 280 74V112H0z" fill="#97C459" />
      <rect y="74" width="280" height="38" fill="#639922" />
      <path d="M95 92L135 40 175 92z" fill="#D85A30" />
      <path d="M122 92L135 62 148 92z" fill="#4A1B0C" />
      <circle cx="206" cy="62" r="8.1" fill="#C98A62" />
      <path d="M193.4 94.4v-10.8a12.6 12.6 0 0 1 25.2 0v10.8z" fill="#0A0AF0" />
      <circle cx="234" cy="66" r="7.2" fill="#C98A62" />
      <path d="M222.8 94.8v-9.6a11.2 11.2 0 0 1 22.4 0v9.6z" fill="#FAC775" />
      <circle cx="64" cy="64" r="8.1" fill="#C98A62" />
      <path d="M51.4 96.4v-10.8a12.6 12.6 0 0 1 25.2 0v10.8z" fill="#D4537E" />
    </>
  ),
  lake: () => (
    <>
      <rect width="280" height="112" fill="#CDEBF5" />
      <path d="M0 58L50 24 100 58 160 20 230 58 280 36V70H0z" fill="#5DCAA5" />
      <rect y="62" width="280" height="50" fill="#378ADD" />
      <circle cx="116" cy="56" r="5.9" fill="#C98A62" />
      <path d="M106.9 79.4v-7.8a9.1 9.1 0 0 1 18.2 0v7.8z" fill="#D85A30" />
      <path d="M90 78H190L174 96H106z" fill="#993C1D" />
      <path d="M138 76V30L176 72z" fill="#FFFFFF" />
    </>
  ),
  web: () => (
    <>
      <rect width="280" height="112" fill="#E6E8FF" />
      <rect x="76" y="14" width="128" height="78" rx="6" fill="#14143C" />
      <rect x="83" y="21" width="114" height="64" fill="#B5D4F4" />
      <circle cx="140" cy="44" r="10.3" fill="#E8B48C" />
      <path d="M124 85v-13.7a16 16 0 0 1 31.9 0v13.7z" fill="#0A0AF0" />
      <rect x="60" y="92" width="160" height="8" rx="4" fill="#878787" />
      <rect x="26" y="70" width="24" height="30" rx="3" fill="#D85A30" />
      <path d="M38 70C20 58 26 40 38 34 50 44 54 58 38 70" fill="#639922" />
      <rect x="232" y="78" width="20" height="22" rx="3" fill="#FFFFFF" />
    </>
  ),
  grid: () => (
    <>
      <rect width="280" height="112" fill="#14143C" />
      <rect x="24" y="8" width="112" height="46" fill="#9FE1CB" />
      <rect x="144" y="8" width="112" height="46" fill="#FAC775" />
      <rect x="24" y="60" width="112" height="46" fill="#F4C0D1" />
      <rect x="144" y="60" width="112" height="46" fill="#B5D4F4" />
      {person(80, 25, 7.2, "#0F6E56", "#C98A62")}
      {person(200, 25, 7.2, "#993C1D", "#C98A62")}
      {person(80, 77, 7.2, "#0A0AF0", "#C98A62")}
      {person(200, 77, 7.2, "#534AB7", "#C98A62")}
    </>
  ),
  circle: () => (
    <>
      <rect width="280" height="112" fill="#E1F5EE" />
      <rect x="20" y="10" width="54" height="40" fill="#B5D4F4" />
      <rect y="86" width="280" height="26" fill="#F5C4B3" />
      {person(84, 56, 9.9, "#1D9E75", "#E8B48C")}
      {person(122, 46, 9.9, "#D85A30", "#E8B48C")}
      {person(160, 46, 9.9, "#534AB7", "#E8B48C")}
      {person(198, 56, 9.9, "#0A0AF0", "#E8B48C")}
      <ellipse cx="141" cy="94" rx="42" ry="9" fill="#993C1D" />
    </>
  ),
  art: () => (
    <>
      <rect width="280" height="112" fill="#FBEAF0" />
      <rect
        x="98"
        y="8"
        width="84"
        height="54"
        fill="#FFFFFF"
        stroke="#993C1D"
        stroke-width="3"
      />
      <circle cx="122" cy="32" r="11" fill="#FAC775" />
      <path d="M104 58L134 36 176 58z" fill="#5DCAA5" />
      {person(66, 52, 9.9, "#0A0AF0", "#E8B48C")}
      {person(214, 52, 9.9, "#D85A30", "#E8B48C")}
      <rect y="88" width="280" height="24" fill="#C98A62" />
    </>
  ),
  other: () => (
    <>
      <rect width="280" height="112" fill="#ECEEFB" />
      <rect x="104" y="12" width="72" height="70" rx="6" fill="#FFFFFF" />
      <path d="M104 18a6 6 0 0 1 6-6h60a6 6 0 0 1 6 6v12h-72z" fill="#0A0AF0" />
      <circle cx="122" cy="46" r="4.5" fill="#B9BCDD" />
      <circle cx="140" cy="46" r="4.5" fill="#D85A30" />
      <circle cx="158" cy="46" r="4.5" fill="#B9BCDD" />
      <circle cx="122" cy="64" r="4.5" fill="#B9BCDD" />
      <circle cx="140" cy="64" r="4.5" fill="#B9BCDD" />
      <circle cx="158" cy="64" r="4.5" fill="#5DCAA5" />
      <rect y="92" width="280" height="20" fill="#B9BCDD" />
      {person(62, 66, 8.1, "#D4537E", "#C98A62")}
      {person(218, 66, 8.1, "#0F6E56", "#C98A62")}
    </>
  ),
};

interface IllustrationProps {
  name: IllustrationName;
  class?: string;
}

const Illustration: Component<IllustrationProps> = (props) => (
  <svg
    viewBox="0 0 280 112"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    class={props.class}
  >
    <Dynamic component={SCENES[props.name]} />
  </svg>
);

export default Illustration;
