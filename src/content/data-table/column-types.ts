import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "column-types",
  title: "Column types",
  group: "Columns",
  order: 2,
  summary:
    "The type of a column controls how its cells look, sort and filter, and which editor they open. If the values are not short texts, set the type.",
  api: ["DataTable"],
  columnOptions: ["type", "valueOptions", "separator"],
  types: ["ColumnType", "ValueOption"],
  examples: [
    {
      file: "Values",
      title: "Text, number, date and yes or no",
      text: "Set `type` to `number`, `date`, `dateTime` or `boolean`. Without it, the type is `string`. A date column needs `Date` objects. To convert a text into a date, use `valueGetter`.",
    },
    {
      file: "LongText",
      title: "Long text",
      text: "A `longText` cell shows the start of the text. The button at its end opens the whole text.",
    },
    {
      file: "Options",
      title: "One or several choices",
      text: "Use `singleSelect` for one choice and `multiSelect` for an array of choices. `valueOptions` lists the choices. If the value is a code, add a `label`. The filter and the editor show the same list.",
    },
    {
      file: "Actions",
      title: "Actions",
      text: "An `actions` column holds buttons and no value. A person cannot sort, filter or export it. Its `renderCell` returns an `ActionsCell`.",
    },
    {
      file: "Custom",
      title: "Any other value",
      text: "For a value that fits no other type, for example a colour, use `custom`. Draw it with `renderCell`. The column sorts and filters it as text, so disable the actions that are not useful.",
    },
  ],
} satisfies DataTableDoc;
