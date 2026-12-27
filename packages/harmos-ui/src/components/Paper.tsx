import { type ComponentProps } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: { root: "min-w-0 bg-card text-ink" },
  variants: {
    variant: {
      outlined: { root: "border border-edge card-filter" },
      elevation: {},
    },
    elevation: {
      1: { root: "shadow-xs" },
      2: { root: "shadow-sm" },
      3: { root: "shadow-md" },
      4: { root: "shadow-lg" },
      5: { root: "shadow-xl" },
    },
    square: { false: { root: "rounded-3xl" } },
  },
  compoundVariants: [
    {
      when: { variant: "outlined" },
      classes: { root: "shadow-(--card-shadow)" },
    },
  ],
});

/** The props of `Paper`. */
export interface PaperProps extends Styled<ComponentProps<"div">, "root"> {
  /** `outlined` has a thin border. `elevation` has a shadow. */
  variant?: "outlined" | "elevation";
  /** The strength of the shadow, with the variant `elevation`. */
  elevation?: 0 | 1 | 2 | 3 | 4 | 5;
  /** Leaves out the round corners. */
  square?: boolean;
  /** Another element to render, for example `<section />`. */
  render?: useRender.RenderProp;
}

/** A plain raised block. `Card` adds the parts of a card to it. */
export default function Paper(inProps: PaperProps) {
  const {
    variant = "outlined",
    elevation = 1,
    square = false,
    render,
    className,
    classes,
    ...props
  } = useThemeProps("Paper", inProps);
  const slot = useSlotClasses(
    "Paper",
    styles,
    { className, classes },
    { variant, elevation, square },
  );
  return useRender({
    defaultTagName: "div",
    render,
    props: { ...props, className: slot.root },
  });
}
