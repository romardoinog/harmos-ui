import { type ComponentProps } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: {
    root: "inline-block shrink-0 text-(--tone-text)",
    svg: "size-full -rotate-90",
    track: "stroke-current opacity-20",
    circle:
      "stroke-current transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none",
  },
  variants: {
    variant: {
      indeterminate: { svg: "animate-spin motion-reduce:animate-none" },
      determinate: {},
    },
  },
});

/** The props of `CircularProgress`. */
export interface CircularProgressProps
  extends Styled<ComponentProps<"span">, "root" | "svg" | "track" | "circle"> {
  /** `determinate` shows `value`. `indeterminate` turns while the length of the work is unknown. */
  variant?: "indeterminate" | "determinate";
  /** The done part, from 0 to 100. */
  value?: number;
  color?: Color;
  /** The width in pixels, or a CSS length. */
  size?: number | string;
  /** The width of the line, for a circle of 44. */
  thickness?: number;
}

/** A turning circle for work in progress. Give it an `aria-label`. */
export default function CircularProgress(inProps: CircularProgressProps) {
  const {
    variant = "indeterminate",
    value = 0,
    color = "primary",
    size = 40,
    thickness = 4,
    className,
    classes,
    style,
    ...props
  } = useThemeProps("CircularProgress", inProps);
  const slot = useSlotClasses(
    "CircularProgress",
    styles,
    { className, classes },
    { variant, color },
  );
  const isDeterminate = variant === "determinate";
  const radius = (44 - thickness) / 2;
  const length = 2 * Math.PI * radius;
  const done = isDeterminate ? value / 100 : 0.3;
  const circle = {
    cx: 22,
    cy: 22,
    r: radius,
    fill: "none",
    strokeWidth: thickness,
  };
  return (
    <span
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={isDeterminate ? Math.round(value) : undefined}
      {...props}
      className={slot.root}
      style={{ width: size, height: size, ...style }}
    >
      <svg viewBox="0 0 44 44" aria-hidden="true" className={slot.svg}>
        <circle {...circle} className={slot.track} />
        <circle
          {...circle}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - done)}
          className={slot.circle}
        />
      </svg>
    </span>
  );
}
