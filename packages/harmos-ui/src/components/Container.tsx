import { type ComponentProps } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: { root: "mx-auto w-full min-w-0" },
  variants: {
    maxWidth: {
      xs: { root: "max-w-md" },
      sm: { root: "max-w-2xl" },
      md: { root: "max-w-4xl" },
      lg: { root: "max-w-6xl" },
      xl: { root: "max-w-screen-2xl" },
      none: {},
    },
    disableGutters: { false: { root: "px-4 sm:px-6" } },
  },
});

/** The props of `Container`. */
export interface ContainerProps extends Styled<ComponentProps<"div">, "root"> {
  maxWidth?: "xs" | "sm" | "md" | "lg" | "xl" | "none";
  /** Leaves out the room at both sides. */
  disableGutters?: boolean;
  /** Another element to render, for example `<main />`. */
  render?: useRender.RenderProp;
}

/** Centres the content of a page and limits its width. */
export default function Container(inProps: ContainerProps) {
  const {
    maxWidth = "lg",
    disableGutters = false,
    render,
    className,
    classes,
    ...props
  } = useThemeProps("Container", inProps);
  const slot = useSlotClasses(
    "Container",
    styles,
    { className, classes },
    { maxWidth, disableGutters },
  );
  return useRender({
    defaultTagName: "div",
    render,
    props: { ...props, className: slot.root },
  });
}
