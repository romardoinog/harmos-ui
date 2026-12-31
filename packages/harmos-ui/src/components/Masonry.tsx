import { type ComponentProps } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import getResponsiveVars, { type Responsive } from "../utils/getResponsiveVars";
import toSpacing from "../utils/toSpacing";

const styles = createStyles({
  slots: {
    root: "w-full responsive-count gap-x-(--gap) [&>*]:mb-(--gap) [&>*]:break-inside-avoid",
  },
});

/** The props of `Masonry`. */
export interface MasonryProps extends Styled<ComponentProps<"div">, "root"> {
  /** The number of columns. It can differ per breakpoint. */
  columns?: Responsive<number>;
  /** The room between the blocks, in steps of 4px. */
  spacing?: number;
}

/** Blocks of different heights without gaps. The order runs down each column. */
export default function Masonry(inProps: MasonryProps) {
  const {
    columns = { xs: 1, sm: 2, lg: 3 },
    spacing = 4,
    className,
    classes,
    style,
    ...props
  } = useThemeProps("Masonry", inProps);
  const slot = useSlotClasses("Masonry", styles, { className, classes }, {});
  const vars: Record<string, string> = {
    ...getResponsiveVars("count", columns, String),
    "--gap": toSpacing(spacing),
  };
  return <div {...props} className={slot.root} style={{ ...vars, ...style }} />;
}
