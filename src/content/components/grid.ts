import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "grid",
  title: "Grid",
  group: "Layout",
  summary:
    "A grid is a layout of 12 columns that can change with the width of the screen. Use it for blocks in rows and columns. For one row or one column, use `Stack`.",
  api: ["Grid"],
  examples: [
    {
      file: "Basic",
      title: "Columns",
      text: "A `Grid` with `container` holds the items. `size` is the number of columns that an item uses, and a full row has 12.",
    },
    {
      file: "Spacing",
      title: "Spacing",
      text: "`spacing` uses the scale of Tailwind, in steps of 4px. In this component, `spacing={4}` is 16px, and not 32px as in Material UI.",
    },
    {
      file: "Responsive",
      title: "Breakpoints",
      text: "`size`, `spacing`, `columns` and `offset` take one value, or one value per breakpoint. On a phone, these cards are below each other. From `sm`, they are in two columns.",
    },
    {
      file: "Offset",
      title: "Free columns",
      text: "`offset` keeps columns free at the start of the row. It counts from the first column, and not from the previous item. An item with an `offset` also needs a `size`.",
    },
    {
      file: "Nested",
      title: "A grid in a grid",
      text: "An item can also be a container. The inner grid has 12 columns of its own.",
    },
    {
      file: "ColumnCount",
      title: "Number of columns",
      text: "`columns` changes the 12 columns to another number. If 12 columns do not divide well, change the number, for example for the days of a week.",
    },
  ],
} satisfies ComponentDoc;
