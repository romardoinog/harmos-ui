import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "parts",
  title: "Parts of the table",
  group: "Components",
  order: 1,
  summary:
    "The table consists of parts, such as the toolbar, the column titles, the rows and the footer. This page shows the name of each part. Change the look of a part with `classes`, or replace the part with your own component in `slots`.",
  api: ["DataTable", "Toolbar", "ColumnMenuItems", "ActionsCell"],
  props: ["classes", "slots", "showToolbar", "toolbarActions", "hideFooter"],
  types: ["DataTableSlot", "DataTableSlots"],
  examples: [
    {
      file: "FindPart",
      title: "Find a part",
      text: "Pick a name, and the table marks that part. The mark is a class in `classes`, so your own classes go to the same place. A few more names are not in the list: `table`, `headRow`, `cellLabel` and `detailPanel`, which is the block under an open row.",
    },
    {
      file: "SwapParts",
      title: "Replace a part",
      text: "Each switch puts a component into `slots` or takes it out. Without the component, the table shows its own part. The page Replace parts has more examples, and the page Toolbar lists the buttons for a toolbar of your own.",
    },
  ],
} satisfies DataTableDoc;
