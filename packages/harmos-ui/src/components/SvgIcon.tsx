import { type ComponentProps } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: { root: "inline-block size-[1em] shrink-0 fill-current" },
  variants: {
    fontSize: {
      inherit: {},
      small: { root: "text-xl" },
      medium: { root: "text-2xl" },
      large: { root: "text-4xl" },
    },
    hasColor: { true: { root: "text-(--tone-text)" } },
  },
});

/** The props of `SvgIcon`. */
export interface SvgIconProps extends Styled<ComponentProps<"svg">, "root"> {
  fontSize?: "inherit" | "small" | "medium" | "large";
  color?: Color | null;
  /** The name of the icon for a screen reader. Without it, the icon is decoration. */
  titleAccess?: string | null;
}

/** The frame for the path of an own icon, in a 24 by 24 box. */
export default function SvgIcon(inProps: SvgIconProps) {
  const {
    fontSize = "medium",
    color = null,
    titleAccess = null,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("SvgIcon", inProps);
  const slot = useSlotClasses(
    "SvgIcon",
    styles,
    { className, classes },
    { fontSize, color, hasColor: color != null },
  );
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: the title is in the children if the icon has a name.
    <svg
      viewBox="0 0 24 24"
      role={titleAccess == null ? undefined : "img"}
      aria-hidden={titleAccess == null ? true : undefined}
      {...props}
      className={slot.root}
    >
      {titleAccess == null ? null : <title>{titleAccess}</title>}
      {children}
    </svg>
  );
}
