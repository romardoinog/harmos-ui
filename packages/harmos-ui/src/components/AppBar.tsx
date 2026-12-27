import { type ComponentProps } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: {
    // The padding keeps the bar clear of the notch of a phone.
    root: "z-30 w-full pt-[env(safe-area-inset-top)]",
  },
  variants: {
    position: {
      // A z-index also works on a static child of a flex box, so `static` must reset it.
      static: { root: "static z-auto" },
      sticky: { root: "sticky top-0" },
      fixed: { root: "fixed inset-x-0 top-0" },
    },
    hasTone: {
      true: { root: "bg-(--tone) text-(--on-tone)" },
      false: { root: "border-b border-line bg-card text-ink" },
    },
  },
});

/** The props of `AppBar`. */
export interface AppBarProps extends Styled<ComponentProps<"header">, "root"> {
  position?: "static" | "sticky" | "fixed";
  /** `default` is the colour of a card. */
  color?: Color | "default";
}

/** The bar at the top of an app. Put a `Toolbar` in it. */
export default function AppBar(inProps: AppBarProps) {
  const {
    position = "sticky",
    color = "default",
    className,
    classes,
    ...props
  } = useThemeProps("AppBar", inProps);
  const hasTone = color !== "default";
  const slot = useSlotClasses(
    "AppBar",
    styles,
    { className, classes },
    { position, hasTone, color: hasTone ? color : null },
  );
  return <header {...props} className={slot.root} />;
}

const toolbarStyles = createStyles({
  slots: { root: "flex w-full min-w-0 items-center gap-2" },
  variants: {
    variant: {
      regular: { root: "min-h-14 sm:min-h-16" },
      dense: { root: "min-h-12" },
    },
    disableGutters: { false: { root: "px-4 sm:px-6" } },
  },
});

/** The props of `Toolbar`. */
export interface ToolbarProps extends Styled<ComponentProps<"div">, "root"> {
  variant?: "regular" | "dense";
  /** Leaves out the room at both sides. */
  disableGutters?: boolean;
}

/** One row of titles and buttons, for example in an `AppBar`. */
export function Toolbar(inProps: ToolbarProps) {
  const {
    variant = "regular",
    disableGutters = false,
    className,
    classes,
    ...props
  } = useThemeProps("Toolbar", inProps);
  const slot = useSlotClasses(
    "Toolbar",
    toolbarStyles,
    { className, classes },
    { variant, disableGutters },
  );
  return <div {...props} className={slot.root} />;
}
