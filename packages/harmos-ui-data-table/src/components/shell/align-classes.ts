import { type ColumnAlign } from "../../features/columns/types";

/** Puts the items of a flex line at the side where a column has its values. */
export const JUSTIFY = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
} as const satisfies Record<ColumnAlign, string>;
