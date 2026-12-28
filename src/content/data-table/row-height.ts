import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "row-height",
  title: "Row height and density",
  group: "Rows",
  order: 2,
  summary:
    "Each row is 44 pixels high. You can change the height for all rows or for one row, or let the content decide it. On a narrow screen each row is a card, and its content always decides the height.",
  api: ["DataTable", "DensityMenu"],
  props: [
    "rowHeight",
    "getRowHeight",
    "getEstimatedRowHeight",
    "density",
    "onDensityChange",
    "disableDensitySelector",
    "getRowSpacing",
    "rowSpacingType",
  ],
  methods: ["getDensity", "setDensity", "resetRowHeights"],
  types: ["Density", "RowHeightParams", "RowPlaceParams"],
  examples: [
    {
      file: "SameHeight",
      title: "One height for all rows",
      text: "Set `rowHeight` in pixels, for example to show two lines in a cell. The table multiplies it with the density.",
    },
    {
      file: "AutoHeight",
      title: "The height of the content",
      text: "Return `auto` from `getRowHeight`. A long text then wraps into lines, and the cell shows the full text. `getEstimatedRowHeight` helps a long table to position the rows that it did not measure yet.",
    },
    {
      file: "HeightPerRow",
      title: "Another height for some rows",
      text: "Return a number for one row, and null for the normal height. The table uses the number as it is. If the row must follow the density, multiply the number with `densityFactor`.",
    },
    {
      file: "DensityChoice",
      title: "Density",
      text: "The toolbar has a menu with three densities. Store the choice from `onDensityChange`. Then pass it back in `density`. `disableDensitySelector` removes the menu. With `compact`, the frame has a corner of 16 pixels in place of 24. A class in `classes.frame` has priority.",
    },
    {
      file: "Spacing",
      title: "Space between rows",
      text: 'Return `top` and `bottom` in pixels from `getRowSpacing`. The space is empty by default. With `rowSpacingType="border"`, it has the colour of the lines.',
    },
  ],
} satisfies DataTableDoc;
