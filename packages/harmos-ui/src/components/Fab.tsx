import { type Button as BaseButton } from "@base-ui/react/button";

import createStyles from "../theme/createStyles";
import { type Color, type Size, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { FOCUS_RING, ICON_BESIDE_TEXT, ICON_SIZE } from "../utils/classes";

const styles = createStyles({
  slots: {
    root: `inline-flex shrink-0 items-center justify-center gap-2 bg-(--tone) font-(weight:--label-weight) text-(--on-tone) shadow-lg transition-colors hover:bg-(--tone-hover) data-disabled:pointer-events-none data-disabled:opacity-50 ${ICON_SIZE} ${FOCUS_RING}`,
  },
  variants: {
    variant: {
      circular: { root: "circle" },
      extended: { root: `rounded-2xl px-5 text-sm ${ICON_BESIDE_TEXT}` },
    },
    size: {
      small: { root: "h-11 min-w-11 text-lg" },
      medium: { root: "h-12 min-w-12 text-xl" },
      large: { root: "h-14 min-w-14 text-2xl" },
    },
  },
  compoundVariants: [
    { when: { variant: "extended" }, classes: { root: "text-sm" } },
  ],
});

/** The props of `Fab`. */
export interface FabProps extends Styled<BaseButton.Props, "root"> {
  color?: Color;
  size?: Size;
  /** `extended` has room for a text beside the icon. */
  variant?: "circular" | "extended";
}

/** The floating button for the main action of a screen. */
export default function Fab(inProps: FabProps) {
  const {
    color = "primary",
    size = "large",
    variant = "circular",
    className,
    classes,
    ...props
  } = useThemeProps("Fab", inProps);
  const slot = useSlotClasses(
    "Fab",
    styles,
    { className, classes },
    { color, size, variant },
  );
  return <ButtonBase {...props} className={slot.root} />;
}
