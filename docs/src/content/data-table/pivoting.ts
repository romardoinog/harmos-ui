import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "pivoting",
  title: "Pivoting",
  group: "Grouping and analysis",
  order: 4,
  summary:
    "Pivoting makes new columns from the values of a field, and fills them with sums or other results. Use it to compare two things at once, for example the sales of each shop per size.",
  api: ["DataTable"],
  props: [
    "pivotModel",
    "onPivotModelChange",
    "pivotActive",
    "onPivotActiveChange",
    "pivotingColDef",
    "getPivotDerivedColumns",
    "disablePivoting",
  ],
  columnOptions: ["pivotable"],
  methods: [
    "getPivotModel",
    "setPivotModel",
    "isPivotActive",
    "setPivotActive",
    "getPivotFields",
  ],
  types: ["PivotModel", "PivotColumnOverrides"],
  examples: [
    {
      file: "ShopsAndSizes",
      title: "Rows, columns and values",
      text: "The model has three lists: `rows`, `columns` and `values`. Each value names a function, here `sum`. A card on a narrow screen puts the group title before each column title, for example `Large · Cups`.",
    },
    {
      file: "Panel",
      title: "Let a person build the pivot",
      text: "`showToolbar` adds the button `Pivot` that opens the pivot dropdown. A person enables the pivot there, and moves the fields between the lists. `pivotable: false` keeps a column out of the dropdown. An active pivot of loaded rows ignores the filters on your columns, and the toolbar says how many.",
    },
    {
      file: "Dates",
      title: "Years and quarters",
      text: "A column of the type `date` offers two more fields: its name with `-year` and with `-quarter`. Two fields in `columns` make two levels of group titles. Return your own fields from `getPivotDerivedColumns`.",
    },
    {
      file: "OwnColumns",
      title: "Change the new columns",
      text: "`pivotingColDef` changes the columns that the pivot makes. As a function, it gets the field and the values above the column. Here, every column gets a new column title, and the column of the mangoes gets a colour.",
    },
    {
      file: "OnAndOff",
      title: "Turn the pivot on and off",
      text: "Keep `pivotActive` and `pivotModel` in your state to control the pivot. To see the rows behind the numbers, set the switch to off. The model stays for the next time.",
    },
  ],
} satisfies DataTableDoc;
