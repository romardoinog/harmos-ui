import { type ComponentProps, createContext, useContext, useMemo } from "react";

import createPart, { type PartProps } from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

import { ArrowUpIcon } from "../utils/icons";

/** What a cell needs to know about the table around it. */
const TableContext = createContext<{
  size: "small" | "medium";
  stickyHeader: boolean;
}>({ size: "medium", stickyHeader: false });
const TableHeadContext = createContext(false);

/** The frame of a `Table`. A wide table scrolls sideways inside it. */
export const TableContainer = createPart(
  "TableContainer",
  "div",
  "w-full overflow-x-auto rounded-3xl border border-edge bg-card shadow-(--card-shadow) card-filter",
);

const tableStyles = createStyles({
  slots: { root: "w-full border-collapse text-start text-sm" },
  variants: {
    // A sticky cell loses its border with `border-collapse`.
    stickyHeader: { true: { root: "border-separate border-spacing-0" } },
  },
});

/** The props of `Table`. */
export interface TableProps extends Styled<ComponentProps<"table">, "root"> {
  size?: "small" | "medium";
  /** Keeps the header in view while the `TableContainer` scrolls. */
  stickyHeader?: boolean;
}

/** A plain table: the app writes each row and cell. */
export default function Table(inProps: TableProps) {
  const {
    size = "medium",
    stickyHeader = false,
    className,
    classes,
    ...props
  } = useThemeProps("Table", inProps);
  const slot = useSlotClasses(
    "Table",
    tableStyles,
    { className, classes },
    { size, stickyHeader },
  );
  const table = useMemo(() => ({ size, stickyHeader }), [size, stickyHeader]);
  return (
    <TableContext value={table}>
      <table {...props} className={slot.root} />
    </TableContext>
  );
}

const Head = createPart("TableHead", "thead", "text-muted");

/** The header of a `Table`. Each `TableCell` in it is a column header. */
export function TableHead(props: PartProps<"thead">) {
  return (
    <TableHeadContext value={true}>
      <Head {...props} />
    </TableHeadContext>
  );
}

/** The rows of a `Table`. */
export const TableBody = createPart(
  "TableBody",
  "tbody",
  "[&>tr:last-child>*]:border-b-0",
);

/** The last rows of a `Table`, for example a total. */
export const TableFooter = createPart(
  "TableFooter",
  "tfoot",
  "font-(weight:--label-weight) [&>tr>*]:border-t [&>tr>*]:border-b-0",
);

const rowStyles = createStyles({
  slots: { root: "" },
  variants: {
    hover: { true: { root: "hover:bg-ink/4" } },
    selected: { true: { root: "bg-accent/8 hover:bg-accent/12" } },
  },
});

/** The props of `TableRow`. */
export interface TableRowProps extends Styled<ComponentProps<"tr">, "root"> {
  /** Marks the row under the pointer. */
  hover?: boolean;
  selected?: boolean;
}

/** One row of a `Table`. */
export function TableRow(inProps: TableRowProps) {
  const {
    hover = false,
    selected = false,
    className,
    classes,
    ...props
  } = useThemeProps("TableRow", inProps);
  const slot = useSlotClasses(
    "TableRow",
    rowStyles,
    { className, classes },
    { hover, selected },
  );
  return (
    <tr
      {...props}
      data-selected={selected || undefined}
      className={slot.root}
    />
  );
}

const cellStyles = createStyles({
  slots: { root: "border-b border-line text-start align-middle" },
  variants: {
    size: {
      small: {
        root: "px-[calc(var(--cell-padding)*0.75)] py-[calc(var(--cell-padding-y)*0.5)]",
      },
      medium: { root: "px-(--cell-padding) py-(--cell-padding-y)" },
    },
    align: {
      left: {},
      center: { root: "text-center" },
      right: { root: "text-end tabular-nums" },
    },
    isHead: {
      true: { root: "text-xs font-(weight:--label-weight) whitespace-nowrap" },
    },
    stickyHeader: { true: {} },
  },
  compoundVariants: [
    {
      when: { isHead: true, stickyHeader: true },
      classes: { root: "sticky top-0 z-10 bg-card" },
    },
  ],
});

/** The props of `TableCell`. */
export interface TableCellProps
  extends Styled<Omit<ComponentProps<"td">, "align">, "root"> {
  align?: "left" | "center" | "right";
}

/** One cell of a `Table`. It is a `th` inside a `TableHead`, and a `td` elsewhere. */
export function TableCell(inProps: TableCellProps) {
  const {
    align = "left",
    className,
    classes,
    ...props
  } = useThemeProps("TableCell", inProps);
  const isHead = useContext(TableHeadContext);
  const table = useContext(TableContext);
  const slot = useSlotClasses(
    "TableCell",
    cellStyles,
    { className, classes },
    { align, isHead, ...table },
  );
  if (isHead) return <th scope="col" {...props} className={slot.root} />;
  return <td {...props} className={slot.root} />;
}

const sortStyles = createStyles({
  slots: {
    root: `group/sort inline-flex max-w-full items-center gap-1 rounded-md text-start hover:text-ink data-active:text-ink pointer-coarse:min-h-11 ${FOCUS_RING}`,
    icon: "shrink-0 opacity-0 transition-[opacity,rotate] group-hover/sort:opacity-50 group-focus-visible/sort:opacity-50 group-data-active/sort:opacity-100 motion-reduce:transition-none",
  },
  variants: { direction: { asc: {}, desc: { icon: "rotate-180" } } },
});

/** The props of `TableSortLabel`. */
export interface TableSortLabelProps
  extends Styled<ComponentProps<"button">, "root" | "icon"> {
  /** Whether the table is sorted by this column. */
  active?: boolean;
  direction?: "asc" | "desc";
}

/** The button in a column header that sorts the table. */
export function TableSortLabel(inProps: TableSortLabelProps) {
  const {
    active = false,
    direction = "asc",
    children,
    className,
    classes,
    ...props
  } = useThemeProps("TableSortLabel", inProps);
  const slot = useSlotClasses(
    "TableSortLabel",
    sortStyles,
    { className, classes },
    { active, direction },
  );
  return (
    <button
      type="button"
      {...props}
      data-active={active || undefined}
      className={slot.root}
    >
      <span className="truncate">{children}</span>
      <ArrowUpIcon className={slot.icon} />
    </button>
  );
}
