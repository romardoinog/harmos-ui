import { type Button as BaseButton } from "@base-ui/react/button";

import createStyles from "../theme/createStyles";
import { type Color, type ControlSize, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { FOCUS_RING, ICON_SIZE } from "../utils/classes";
import toShortSize from "../utils/toShortSize";

const styles = createStyles({
  slots: {
    // `[&>*>svg]` reaches an icon with a `Badge` around it.
    root: `inline-grid shrink-0 place-items-center rounded-2xl text-(--tone-text) transition-colors hover:bg-(--tone-text)/10 data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 [&>*>svg:not([class*='size-'])]:size-[1em] ${ICON_SIZE} ${FOCUS_RING}`,
  },
  variants: {
    size: {
      xs: { root: "size-6 rounded-lg text-sm" },
      sm: { root: "size-8 rounded-xl text-base" },
      md: { root: "size-10 text-xl" },
      lg: { root: "size-12 text-2xl" },
    },
    edge: {
      start: { root: "-ms-2" },
      end: { root: "-me-2" },
    },
  },
  // The icon of an `xs` button has only 5px around it, so an offset of 8px would move it past the
  // edge.
  compoundVariants: [
    { when: { size: "xs", edge: "start" }, classes: { root: "-ms-1.25" } },
    { when: { size: "xs", edge: "end" }, classes: { root: "-me-1.25" } },
  ],
});

/** The props of `IconButton`. */
export interface IconButtonProps extends Styled<BaseButton.Props, "root"> {
  color?: Color;
  /** `xs`, `sm`, `md` or `lg`. The long names `small`, `medium` and `large` equal the last three. */
  size?: ControlSize;
  /** Pulls the button to an edge, so that its icon lines up with the text of the block. */
  edge?: "start" | "end" | null;
}

/**
 * A button that shows only an icon. An icon has no text, so give it an `aria-label`, or wrap it in
 * a `Tooltip` with a text `title`, which names it.
 */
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
    { color, size: toShortSize(size), edge },
  );
  return <ButtonBase {...props} className={slot.root} />;
}
