import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "overlays",
  title: "Overlays",
  group: "Customization",
  order: 4,
  summary:
    "An overlay stands in place of the rows. The table shows one if the rows load, if there are no rows, or if the rows did not load. Change its text with `localeText`, or replace it with your own component.",
  api: ["DataTable", "TableMessage"],
  props: [
    "slots",
    "localeText",
    "loading",
    "loadingVariant",
    "loadingVariantWithoutRows",
    "loadingRowCount",
    "onDataSourceError",
    "height",
  ],
  types: ["DataTableSlots", "LoadingVariant"],
  examples: [
    {
      file: "AllStates",
      title: "Every state",
      text: "Pick a state to see what the table shows. While rows load, it shows grey rows, or a line above the old rows. The other states share one picture with a text below it. If a `height` leaves fewer than 208 pixels below the column titles, the table shows only the text.",
    },
    {
      file: "FailedLoad",
      title: "Rows that did not load",
      text: "If `getRows` of a `dataSource` throws an error, the table shows the picture and a button. Turn on the server, then click the button to load the rows. If the table already has rows, it keeps them and shows the error in one line.",
    },
    {
      file: "OwnMessage",
      title: "Your own text and button",
      text: "`TableMessage` is the picture with your text below it. Its children are the actions. Return it from a component in `slots`, here `noRowsOverlay`. The slots `noResultsOverlay`, `noColumnsOverlay` and `emptyPivotOverlay` work the same way. A screen reader does not hear the text of your own component on its own.",
    },
    {
      file: "OutsideTable",
      title: "Outside of a table",
      text: "`TableMessage` also works without a table, for example for a list that is empty. Its text takes the size and the colour of the text around it. `hidePicture` leaves out the picture.",
    },
  ],
} satisfies DataTableDoc;
