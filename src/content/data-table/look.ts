import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "look",
  title: "Look",
  group: "Customization",
  order: 1,
  summary:
    "Change the look of the table with Tailwind classes: for one part, for some rows or cells, or for every table in the theme. Your classes have priority over the Harmos UI classes.",
  api: ["DataTable"],
  props: [
    "className",
    "classes",
    "getRowClassName",
    "getCellClassName",
    "density",
    "stripedRows",
    "showCellVerticalBorder",
    "showColumnVerticalBorder",
    "layout",
  ],
  columnOptions: [
    "cellClassName",
    "headerClassName",
    "align",
    "headerAlign",
    "display",
  ],
  types: ["DataTableSlot", "CellClassName", "RowPlaceParams", "Density"],
  examples: [
    {
      file: "Parts",
      title: "Classes for the parts",
      text: "`classes` takes the classes of each inner part, for example `frame` or `headCell`. `className` changes the outermost element. The cells in the corners read `--frame-corner`. If you change the corner of `frame`, set this variable to the corner inside its border. Multiply the border by `var(--corner-scale,1)`, because each `--radius-*` already contains this factor. `showCellVerticalBorder` and `showColumnVerticalBorder` draw lines between the columns.",
    },
    {
      file: "Rows",
      title: "Colour some rows",
      text: "`getRowClassName` returns the classes of a row. To colour the row, set the variable `--row-bg`, because every cell reads that variable. Mix the colour with `--color-card`. A pinned cell covers other cells, so its colour must not be transparent.",
    },
    {
      file: "StripedRows",
      title: "Striped rows",
      text: "`stripedRows` gives every second row on the page a faint fill. This helps a person to follow a wide row. A hovered or selected row keeps its own fill, and so do pinned rows and footer rows. The `cards` layout has no stripes.",
    },
    {
      file: "Cells",
      title: "Change some cells",
      text: "`cellClassName` belongs to one column. It is a text, or a function that gets the value and the row. `getCellClassName` runs for the cells of all columns, and `headerClassName` changes the column title.",
    },
    {
      file: "ThemeLook",
      title: "One look for every table",
      text: "Put `defaultProps`, `classes` and `variants` into the theme under `DataTable`. A variant adds its classes only if its props match. It can match each prop that is a text, a number or a boolean. `layout` is `table` or `cards`, whichever shows. The style settings of Harmos UI, such as `--color-edge`, `--cell-padding` and `--focus-width`, change the table without a class.",
    },
    {
      file: "LightAndDark",
      title: "Dark mode",
      text: "Use the colours of the theme, such as `text-pass` or `text-stop`. They change with the mode, so you write one set of classes. To see this, switch the mode of this page.",
    },
  ],
} satisfies DataTableDoc;
