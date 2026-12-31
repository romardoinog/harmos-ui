import { type ComponentProps } from "react";

import {
  LOGO_BAR,
  LOGO_MIRRORS,
  LOGO_QUARTER,
} from "../../constants/logoPaths";

const { topLeft, topRight, bottomLeft, bottomRight } = LOGO_MIRRORS;

/** The logo of HARMOS UI. It is a decoration, so the link or the text around it carries the name. */
export default function Logo(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" {...props}>
      <g className="fill-accent">
        <path d={LOGO_QUARTER} transform={topLeft} />
        <path d={LOGO_QUARTER} transform={topRight} />
        <path d={LOGO_QUARTER} transform={bottomLeft} />
        <path d={LOGO_QUARTER} transform={bottomRight} />
      </g>
      <path className="fill-(--logo-bar)" fillRule="evenodd" d={LOGO_BAR} />
    </svg>
  );
}
