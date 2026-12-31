import { type ComponentProps } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import getResponsiveVars, { type Responsive } from "../utils/getResponsiveVars";
import toSpacing from "../utils/toSpacing";

const styles = createStyles({
  slots: {
    // The `responsive-*` classes of `styles.css` read the variables of `getResponsiveVars`.
    root: "flex min-w-0 responsive-gap responsive-direction",
  },
  variants: {
    alignItems: {
      start: { root: "items-start" },
      center: { root: "items-center" },
      end: { root: "items-end" },
      stretch: { root: "items-stretch" },
      baseline: { root: "items-baseline" },
    },
    justifyContent: {
      start: { root: "justify-start" },
      center: { root: "justify-center" },
      end: { root: "justify-end" },
      "space-between": { root: "justify-between" },
    },
    flexWrap: {
      nowrap: { root: "flex-nowrap" },
      wrap: { root: "flex-wrap" },
    },
  },
});

/** The props of `Stack`. */
export interface StackProps extends Styled<ComponentProps<"div">, "root"> {
  /** One direction, or one per breakpoint: `{ xs: "column", md: "row" }`. */
  direction?: Responsive<"row" | "row-reverse" | "column" | "column-reverse">;
  /** The room between the children, in steps of 4px. It can differ per breakpoint. */
  spacing?: Responsive<number>;
  /** The place of the children across the direction. */
  alignItems?: "start" | "center" | "end" | "stretch" | "baseline";
  /** The place of the children along the direction. */
  justifyContent?: "start" | "center" | "end" | "space-between";
  /** `wrap` moves children that do not fit to a new line. */
  flexWrap?: "nowrap" | "wrap";
  /** Another element to render, for example `<ul />`. */
  render?: useRender.RenderProp;
}

/** Puts its children in a column or a row, with the same room between them. */
export default function Stack(inProps: StackProps) {
  const {
    direction = "column",
    spacing = 0,
    alignItems,
    justifyContent,
    flexWrap,
    render,
    className,
    classes,
    style,
    ...props
  } = useThemeProps("Stack", inProps);
  const slot = useSlotClasses(
    "Stack",
    styles,
    { className, classes },
    { alignItems, justifyContent, flexWrap },
  );
  return useRender({
    defaultTagName: "div",
    render,
    props: {
      ...props,
      className: slot.root,
      style: {
        ...getResponsiveVars("gap", spacing, toSpacing, 0),
        ...getResponsiveVars("direction", direction, String, "column"),
        ...style,
      },
    },
  });
}
