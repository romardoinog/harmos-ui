import { type ComponentProps } from "react";

import {
  LOGO_BAR,
  LOGO_MIRRORS,
  LOGO_QUARTER,
} from "../../constants/logoPaths";

const { topLeft, topRight, bottomLeft, bottomRight } = LOGO_MIRRORS;

/** The picture of the "not found" page: a window with the logo in pieces. It is a decoration. */
export default function BrokenLogo(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 400 260" aria-hidden="true" {...props}>
      <rect
        x="50"
        y="30"
        width="300"
        height="200"
        rx="24"
        className="fill-card stroke-line"
      />
      <path d="M50 64h300" className="stroke-line" />
      <g className="fill-ink/15">
        <circle cx="72" cy="47" r="4" />
        <circle cx="86" cy="47" r="4" />
        <circle cx="100" cy="47" r="4" />
      </g>
      <g transform="translate(144 91) scale(.21875)">
        {/* The dashed lines show the place of each piece that fell out. */}
        <g
          fill="none"
          strokeWidth="6"
          strokeDasharray="16 14"
          className="stroke-ink/30"
        >
          <path d={LOGO_QUARTER} transform={topRight} />
          <path d={LOGO_QUARTER} transform={bottomRight} />
          <path d={LOGO_BAR} />
        </g>
        <g className="fill-accent">
          <path d={LOGO_QUARTER} transform={topLeft} />
          <path d={LOGO_QUARTER} transform={bottomLeft} />
          <g transform="translate(210 -170) rotate(24 438 123)">
            <path d={LOGO_QUARTER} transform={topRight} />
          </g>
          <g transform="translate(150 110) rotate(-20 438 389)">
            <path d={LOGO_QUARTER} transform={bottomRight} />
          </g>
        </g>
        <path
          d={LOGO_BAR}
          fillRule="evenodd"
          transform="translate(-330 70) rotate(-18 256 256)"
          className="fill-(--logo-bar)"
        />
      </g>
    </svg>
  );
}
