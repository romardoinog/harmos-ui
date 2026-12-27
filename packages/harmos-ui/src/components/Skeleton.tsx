import { type ComponentProps } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: { root: "block bg-ink/10" },
  variants: {
    variant: {
      // As high as the letters of a line, so it takes the size of the text around it.
      text: { root: "my-[0.2em] h-[0.8em] rounded-sm" },
      circular: { root: "circle" },
      rectangular: { root: "rounded-none" },
      rounded: { root: "rounded-2xl" },
    },
    animation: {
      pulse: { root: "animate-pulse motion-reduce:animate-none" },
      none: {},
    },
  },
});

/** The props of `Skeleton`. */
export interface SkeletonProps extends Styled<ComponentProps<"span">, "root"> {
  variant?: "text" | "circular" | "rectangular" | "rounded";
  animation?: "pulse" | "none";
  /** The width in pixels, or a CSS length. */
  width?: number | string;
  /** The height in pixels, or a CSS length. */
  height?: number | string;
}

/** A grey shape in the place of content that is still loading. */
export default function Skeleton(inProps: SkeletonProps) {
  const {
    variant = "text",
    animation = "pulse",
    width,
    height,
    className,
    classes,
    style,
    ...props
  } = useThemeProps("Skeleton", inProps);
  const slot = useSlotClasses(
    "Skeleton",
    styles,
    { className, classes },
    { variant, animation },
  );
  return (
    <span
      aria-hidden="true"
      {...props}
      className={slot.root}
      style={{ width, height, ...style }}
    />
  );
}
