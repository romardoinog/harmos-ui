import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "detail-panel",
  title: "Detail panel",
  group: "Rows",
  order: 5,
  summary:
    "A detail panel opens under a row and shows more about it, for example the items of an order. Use it for content that does not fit in a column.",
  api: ["DataTable"],
  props: [
    "getDetailPanelContent",
    "getDetailPanelHeight",
    "detailPanelExpandedRowIds",
    "onDetailPanelExpandedRowIdsChange",
  ],
  methods: [
    "toggleDetailPanel",
    "getExpandedDetailPanels",
    "setExpandedDetailPanels",
    "resetRowHeights",
  ],
  types: ["RowParams"],
  examples: [
    {
      file: "Basic",
      title: "More about a row",
      text: "Return the content from `getDetailPanelContent`. Each row gets a button that opens its panel. By default, the panel is 500 pixels high. To use the height of the content, return `auto` from `getDetailPanelHeight`.",
    },
    {
      file: "SomeRows",
      title: "Only some rows",
      text: "For a row without details, return null. The button of that row is then disabled. On a keyboard, Ctrl and Enter opens the panel from any cell of the row.",
    },
    {
      file: "TableInside",
      title: "A table in the panel",
      text: "The content can be any component, also another `DataTable`. Give the inner table its own `label`. Here, the first panel is open at the start, because its id is in `initialState`.",
    },
    {
      file: "OneAtATime",
      title: "One open panel",
      text: "Pass the open ids in `detailPanelExpandedRowIds`. The callback gets the new ids, and the app decides which ids stay. Here, a new panel closes the previous one.",
    },
    {
      file: "LoadOnOpen",
      title: "Load the details later",
      text: "The table renders the content only while the panel is open, so the request starts then. Keep the answer outside the component. If a panel scrolls out of view, the table removes it from the page and adds it again later.",
    },
  ],
} satisfies DataTableDoc;
