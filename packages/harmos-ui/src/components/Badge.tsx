import { type ComponentProps, type ReactNode } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import isBlank from "../utils/isBlank";

const styles = createStyles({
  slots: {
    root: "relative inline-flex w-fit shrink-0",
    badge:
      "absolute grid place-items-center bg-(--tone) font-(weight:--label-weight) text-(--on-tone) ring-2 ring-surface",
  },
  variants: {
    variant: {
      standard: { badge: "h-5 min-w-5 rounded-lg px-1.5 text-xs tabular-nums" },
      dot: { badge: "circle size-2.5" },
    },
    // The badge sits on the corner, so half of it is outside.
    vertical: {
      top: { badge: "top-0 -translate-y-1/2" },
      bottom: { badge: "bottom-0 translate-y-1/2" },
    },
    horizontal: {
      left: { badge: "left-0 -translate-x-1/2" },
      right: { badge: "right-0 translate-x-1/2" },
    },
  },
});

/** The props of `Badge`. */
export interface BadgeProps
  extends Styled<ComponentProps<"span">, "root" | "badge"> {
  /** What the badge shows: a count or a short text. */
  badgeContent?: ReactNode;
  /** The highest count to show. `120` with a `max` of 99 shows "99+". */
  max?: number;
  /** Shows the badge for a count of 0 too. */
  showZero?: boolean;
  invisible?: boolean;
  /** A `dot` ignores `badgeContent` and `showZero`. `invisible` hides it. */
  variant?: "standard" | "dot";
  color?: Color;
  anchorOrigin?: { vertical: "top" | "bottom"; horizontal: "left" | "right" };
}

/** Puts a count or a dot on the corner of its child. */
export default function Badge(inProps: BadgeProps) {
  const {
    badgeContent = null,
    max = 99,
    showZero = false,
    invisible = false,
    variant = "standard",
    color = "primary",
    anchorOrigin = { vertical: "top", horizontal: "right" },
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Badge", inProps);
  const slot = useSlotClasses(
    "Badge",
    styles,
    { className, classes },
    { variant, color, ...anchorOrigin },
  );
  const isEmpty = isBlank(badgeContent) || (badgeContent === 0 && !showZero);
  const isHidden = invisible || (variant === "standard" && isEmpty);
  const isOverMax = typeof badgeContent === "number" && badgeContent > max;
  let shown: ReactNode = badgeContent;
  if (variant === "dot") shown = null;
  else if (isOverMax) shown = `${max}+`;
  return (
    <span {...props} className={slot.root}>
      {children}
      {isHidden ? null : <span className={slot.badge}>{shown}</span>}
    </span>
  );
}
