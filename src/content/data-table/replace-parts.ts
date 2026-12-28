import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "replace-parts",
  title: "Replace parts",
  group: "Components",
  order: 3,
  summary:
    "The prop `slots` replaces whole parts of the table with your own components. If the props and the texts of a part are not sufficient, use `slots`.",
  api: ["DataTable", "useDataTable", "useDataTableValue", "ColumnMenuItems"],
  props: ["slots", "showToolbar"],
  methods: ["showPanel", "hidePanel", "getState"],
  types: ["DataTableSlots", "DataTableState", "DataTableApi"],
  examples: [
    {
      file: "EmptyTable",
      title: "A table without rows",
      text: "If there are no rows, the table shows `noRowsOverlay`. If no row matches the filter, the table shows `noResultsOverlay`. The table announces its own text to a screen reader, but not your component. `useDataTable` gives your component the methods of the table, here `setRows`. Click the button to see this. If you name the type of your rows, as in `useDataTable<Product>()`, TypeScript checks them.",
    },
    {
      file: "OwnFooter",
      title: "Your own footer",
      text: "`useDataTableValue` reads one value, and your part renders again only if that value changes. Return a number, a text or an object that the table keeps, not a new object. Keep each component and the `slots` object outside the render.",
    },
    {
      file: "ColumnMenu",
      title: "Add to the column menu",
      text: "`columnMenu` gets the `field` of its column. Put your own items next to `ColumnMenuItems`, which draws the items of the table. To see both, open the menu of a column.",
    },
    {
      file: "FilterButtons",
      title: "Your own filter dropdown",
      text: "The table draws only the dropdown, and your component fills it. Open the filter dropdown from the toolbar. Then click a status. `columnsPanel` and `pivotPanel` work the same way.",
    },
    {
      file: "OwnLoading",
      title: "Your own loading state",
      text: "While `loading` is true, `loadingOverlay` covers the rows. Click the button to see it for two seconds.",
    },
  ],
} satisfies DataTableDoc;
