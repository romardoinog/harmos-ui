import { type ComponentProps, useMemo } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type ControlSize, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonGroupContext from "../utils/ButtonGroupContext";
import toShortSize from "../utils/toShortSize";
import { type ButtonVariant } from "./Button";

const styles = createStyles({
  slots: { root: "inline-flex max-w-full" },
  variants: {
    orientation: {
      horizontal: {
        root: "[&>*:not(:first-child)]:-ms-(--default-border-width) [&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none",
      },
      vertical: {
        root: "flex-col [&>*:not(:first-child)]:-mt-(--default-border-width) [&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none",
      },
    },
    fullWidth: { true: { root: "flex w-full [&>*]:flex-1" } },
  },
  compoundVariants: [
    // The border of a button lies over the one before it. Two half-transparent lines would look
    // darker than the frame, so only one of them has a colour.
    {
      when: { variant: "outlined", orientation: "horizontal" },
      classes: { root: "[&>*:not(:first-child)]:border-s-transparent" },
    },
    {
      when: { variant: "outlined", orientation: "vertical" },
      classes: { root: "[&>*:not(:first-child)]:border-t-transparent" },
    },
    // Filled buttons touch, so a thin line in the text colour keeps them apart.
    {
      when: { variant: "contained", orientation: "horizontal" },
      classes: {
        root: "[&>*:not(:first-child)]:border-s-(color:--color-control-edge,color-mix(in_oklab,var(--on-tone)_30%,transparent))",
      },
    },
    {
      when: { variant: "contained", orientation: "vertical" },
      classes: {
        root: "[&>*:not(:first-child)]:border-t-(color:--color-control-edge,color-mix(in_oklab,var(--on-tone)_30%,transparent))",
      },
    },
  ],
});

/** The props of `ButtonGroup`. */
export interface ButtonGroupProps
  extends Styled<ComponentProps<"div">, "root"> {
  /** The variant of every button in the group. */
  variant?: ButtonVariant;
  /** The colour of every button in the group. */
  color?: Color;
  /**
   * The size of every button in the group: `xs`, `sm`, `md` or `lg`. The long names `small`,
   * `medium` and `large` equal the last three.
   */
  size?: ControlSize;
  orientation?: "horizontal" | "vertical";
  fullWidth?: boolean;
}

/** Joins related buttons in one block. Its `variant`, `color` and `size` reach each button. */
export default function ButtonGroup(inProps: ButtonGroupProps) {
  const {
    variant = "outlined",
    color = "primary",
    size = "medium",
    orientation = "horizontal",
    fullWidth = false,
    className,
    classes,
    ...props
  } = useThemeProps("ButtonGroup", inProps);
  const slot = useSlotClasses(
    "ButtonGroup",
    styles,
    { className, classes },
    { variant, color, size: toShortSize(size), orientation, fullWidth },
  );
  // A vertical group makes every button as wide as the widest one.
  const isStretched = fullWidth || orientation === "vertical";
  const group = useMemo(
    () => ({ variant, color, size, isStretched }),
    [variant, color, size, isStretched],
  );
  return (
    <ButtonGroupContext value={group}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for form fields. */}
      <div role="group" {...props} className={slot.root} />
    </ButtonGroupContext>
  );
}
