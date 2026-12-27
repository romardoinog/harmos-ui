import { type ComponentProps } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

const styles = createStyles({
  slots: {
    root: `rounded-sm font-(weight:--label-weight) text-(--tone-text) underline-offset-4 ${FOCUS_RING}`,
  },
  variants: {
    underline: {
      none: {},
      hover: { root: "hover:underline" },
      always: { root: "underline" },
    },
  },
});

/** The props of `Link`. */
export interface LinkProps extends Styled<ComponentProps<"a">, "root"> {
  color?: Color;
  underline?: "none" | "hover" | "always";
  /** The link of a router, for example `<RouterLink to="/tenants" />`. */
  render?: useRender.RenderProp;
}

/** A link in a text. For a link that looks like a button, use `Button` with `href`. */
export default function Link(inProps: LinkProps) {
  const {
    color = "primary",
    underline = "hover",
    render,
    className,
    classes,
    ...props
  } = useThemeProps("Link", inProps);
  const slot = useSlotClasses(
    "Link",
    styles,
    { className, classes },
    { color, underline },
  );
  return useRender({
    defaultTagName: "a",
    render,
    props: { ...props, className: slot.root },
  });
}
