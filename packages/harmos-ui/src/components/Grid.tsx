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
    root: "min-w-0 responsive-span",
  },
  variants: {
    container: { true: { root: "grid responsive-columns responsive-gap" } },
  },
});

/** The props of `Grid`. */
export interface GridProps
  extends Styled<Omit<ComponentProps<"div">, "size">, "root"> {
  /** Makes the element a grid. Its children are `Grid`s with a `size`. */
  container?: boolean;
  /** The number of columns of a container. It can differ per breakpoint. */
  columns?: Responsive<number>;
  /** The room between the items of a container, in steps of 4px. */
  spacing?: Responsive<number>;
  /** The columns that an item takes: `{ xs: 12, md: 6 }`. Without it, an item takes the full row. */
  size?: Responsive<number>;
  /** The columns that stay free before an item. */
  offset?: Responsive<number>;
  /** Another element to render, for example `<section />`. */
  render?: useRender.RenderProp;
}

/** The `grid-column` of an item without a size: from the first line to the last one. */
const FULL_ROW = "1 / -1";

function toColumns(count: number) {
  return `repeat(${count}, minmax(0, 1fr))`;
}

/**
 * Joins the size and the offset of an item: size 6 after 2 free columns → `"3 / span 6"`. An item
 * takes the full row at each breakpoint without a size, and an offset has no effect there.
 */
function getColumnVars(
  size: Responsive<number> | null,
  offset: Responsive<number>,
): Record<string, string> {
  const sizes = getResponsiveVars<number | typeof FULL_ROW>(
    "column",
    size ?? FULL_ROW,
    (span) => (span === FULL_ROW ? span : `span ${span}`),
    FULL_ROW,
  );
  const offsets = getResponsiveVars(
    "column",
    offset,
    (free) => (free === 0 ? "auto" : String(free + 1)),
    0,
  );
  const vars: Record<string, string> = {};
  for (const key in sizes) {
    const span = sizes[key] ?? FULL_ROW;
    vars[key] =
      span === FULL_ROW ? span : `${offsets[key] ?? "auto"} / ${span}`;
  }
  return vars;
}

/** A layout of 12 columns. A `container` holds items, and an item can be a container too. */
export default function Grid(inProps: GridProps) {
  const {
    container = false,
    columns = 12,
    spacing = 0,
    size = null,
    offset = 0,
    render,
    className,
    classes,
    style,
    ...props
  } = useThemeProps("Grid", inProps);
  const slot = useSlotClasses(
    "Grid",
    styles,
    { className, classes },
    { container },
  );
  // The variables of an outer item reach this one, so an item without a size sets them too.
  const vars = getColumnVars(size, offset);
  if (container) {
    Object.assign(
      vars,
      getResponsiveVars("columns", columns, toColumns, 12),
      getResponsiveVars("gap", spacing, toSpacing, 0),
    );
  }
  return useRender({
    defaultTagName: "div",
    render,
    props: { ...props, className: slot.root, style: { ...vars, ...style } },
  });
}
