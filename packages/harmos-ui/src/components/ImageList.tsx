import { type ComponentProps, type ReactNode } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import getResponsiveVars, { type Responsive } from "../utils/getResponsiveVars";
import isBlank from "../utils/isBlank";
import toSpacing from "../utils/toSpacing";

const styles = createStyles({
  slots: {
    root: "grid w-full auto-rows-(--row-height) responsive-columns gap-(--gap)",
  },
});

/** The props of `ImageList`. */
export interface ImageListProps extends Styled<ComponentProps<"ul">, "root"> {
  /** The number of columns. It can differ per breakpoint. */
  cols?: Responsive<number>;
  /** The room between the pictures, in steps of 4px. */
  gap?: number;
  /** The height of a row in pixels. */
  rowHeight?: number;
}

/** A grid of pictures. */
export default function ImageList(inProps: ImageListProps) {
  const {
    cols = { xs: 2, md: 3 },
    gap = 2,
    rowHeight = 180,
    // Safari with VoiceOver reads a list without bullets as no list, so the role is explicit.
    role = "list",
    className,
    classes,
    style,
    ...props
  } = useThemeProps("ImageList", inProps);
  const slot = useSlotClasses("ImageList", styles, { className, classes }, {});
  const vars: Record<string, string> = {
    ...getResponsiveVars(
      "columns",
      cols,
      (count) => `repeat(${count}, minmax(0, 1fr))`,
    ),
    "--row-height": `${rowHeight}px`,
    "--gap": toSpacing(gap),
  };
  return (
    <ul
      {...props}
      role={role}
      className={slot.root}
      style={{ ...vars, ...style }}
    />
  );
}

const itemStyles = createStyles({
  slots: {
    root: "relative min-w-0 overflow-hidden rounded-2xl [&>img]:size-full [&>img]:object-cover",
    bar: "absolute inset-x-0 bottom-0 flex items-center gap-2 bg-midnight/65 px-3 py-2 text-snow",
    title: "truncate text-sm font-(weight:--label-weight)",
    subtitle: "truncate text-xs opacity-80",
  },
});

/** The props of `ImageListItem`. */
export interface ImageListItemProps
  extends Styled<
    Omit<ComponentProps<"li">, "title">,
    "root" | "bar" | "title" | "subtitle"
  > {
  /** The number of columns that the picture takes. */
  cols?: number;
  /** The number of rows that the picture takes. */
  rows?: number;
  /** Shown in a bar over the picture. */
  title?: ReactNode;
  subtitle?: ReactNode;
  /**
   * Shown at the end of the bar, for example an `IconButton` with `color="inherit"`. The bar is
   * dark, and that colour takes over its light text.
   */
  action?: ReactNode;
}

/** One picture of an `ImageList`. Its child is an `img` with an `alt` text. */
export function ImageListItem(inProps: ImageListItemProps) {
  const {
    cols = 1,
    rows = 1,
    title = null,
    subtitle = null,
    action = null,
    children,
    className,
    classes,
    style,
    ...props
  } = useThemeProps("ImageListItem", inProps);
  const slot = useSlotClasses(
    "ImageListItem",
    itemStyles,
    { className, classes },
    {},
  );
  const hasBar = !isBlank(title) || !isBlank(subtitle) || !isBlank(action);
  return (
    <li
      {...props}
      className={slot.root}
      style={{
        gridColumn: `span ${cols}`,
        gridRow: `span ${rows}`,
        ...style,
      }}
    >
      {children}
      {hasBar ? (
        <div className={slot.bar}>
          <div className="min-w-0 flex-1">
            {isBlank(title) ? null : <div className={slot.title}>{title}</div>}
            {isBlank(subtitle) ? null : (
              <div className={slot.subtitle}>{subtitle}</div>
            )}
          </div>
          {action}
        </div>
      ) : null}
    </li>
  );
}
