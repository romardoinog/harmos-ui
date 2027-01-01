import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "columns",
  title: "Columns",
  group: "Columns",
  order: 1,
  summary:
    "A column sets which value of a row the table shows, under which column title and in which form. Pass one object per column to the table. The order of the array is the order on the screen.",
  api: ["DataTable"],
  props: ["columns"],
  columnOptions: [
    "field",
    "headerName",
    "type",
    "valueGetter",
    "valueFormatter",
    "align",
    "headerAlign",
  ],
  methods: [
    "getColumn",
    "getAllColumns",
    "getVisibleColumns",
    "getColumnIndex",
    "getCellValue",
  ],
  types: ["DataTableColumn", "ColumnState", "ColumnAlign"],
  examples: [
    {
      file: "Basic",
      title: "Field and title",
      text: "`field` names the key of the value in the row. An editor suggests the keys of your row type. Any other text compiles too, because a column with a `valueGetter` needs no key, so a typo in a `field` gives no type error. Each `field` must be unique. `headerName` is the column title. A column without it, here `city`, shows its `field`.",
    },
    {
      file: "ValueGetter",
      title: "A value from several keys",
      text: "`valueGetter` returns the value of the cell. The rows here have no total, so the column calculates it. The sort, the filter and the export use the result.",
    },
    {
      file: "ValueFormatter",
      title: "Format a value",
      text: "`valueFormatter` converts the value into the text of the cell. The column still sorts by the value. The function also runs for an empty cell, so it can return a text for that cell.",
    },
    {
      file: "Alignment",
      title: "Alignment",
      text: "`align` moves the content of the cells, and the column title moves with it. To set the position of the column title separately, use `headerAlign`. By default, a column with `type` `number` aligns its content to the end.",
    },
    {
      file: "FromState",
      title: "Columns that depend on state",
      text: "If the columns need a value of the component, create them with `useMemo`. A new array resets the order and the widths that a person set.",
    },
  ],
} satisfies DataTableDoc;
