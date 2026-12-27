import { type Button as BaseButton } from "@base-ui/react/button";

import createStyles from "../theme/createStyles";
import { type Color, type Size, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { FOCUS_RING, ICON_SIZE } from "../utils/classes";

const styles = createStyles({
  slots: {
    // `[&>*>svg]` reaches an icon with a `Badge` around it.
    root: `inline-grid shrink-0 place-items-center rounded-2xl text-(--tone-text) transition-colors hover:bg-(--tone-text)/10 data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 [&>*>svg:not([class*='size-'])]:size-[1em] ${ICON_SIZE} ${FOCUS_RING}`,
  },
  variants: {
    size: {
      small: { root: "size-8 rounded-xl text-base" },
      medium: { root: "size-10 text-xl" },
      large: { root: "size-12 text-2xl" },
    },
    edge: {
      start: { root: "-ms-2" },
      end: { root: "-me-2" },
    },
  },
});

/** The props of `IconButton`. */
export interface IconButtonProps extends Styled<BaseButton.Props, "root"> {
  color?: Color;
  size?: Size;
  /** Pulls the button to an edge, so that its icon lines up with the text of the block. */
  edge?: "start" | "end" | null;
}

/** A button that shows only an icon. Give it an `aria-label`, because an icon has no text. */
export default function IconButton(inProps: IconButtonProps) {
  const {
    color = "secondary",
    size = "medium",
    edge = null,
    className,
    classes,
    ...props
  } = useThemeProps("IconButton", inProps);
  const slot = useSlotClasses(
    "IconButton",
    styles,
    { className, classes },
    { color, size, edge },
  );
  return <ButtonBase {...props} className={slot.root} />;
}
