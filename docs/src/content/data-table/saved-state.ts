import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "saved-state",
  title: "Save and restore",
  group: "Customization",
  order: 6,
  summary:
    "The table can start with a sort, a filter or hidden columns, and your app can save the changes of a person. The state is plain data, so you can store it as JSON in the browser or on your server.",
  api: ["DataTable", "useDataTableApiRef"],
  props: ["initialState", "apiRef", "onStateChange"],
  methods: ["exportState", "restoreState", "getState", "subscribeEvent"],
  types: [
    "DataTableInitialState",
    "ColumnsInitialState",
    "SortingInitialState",
    "FilteringInitialState",
    "PaginationInitialState",
    "RowLayoutInitialState",
    "SelectionInitialState",
    "TreeInitialState",
    "AggregationInitialState",
    "PivotingInitialState",
    "ComputedColumnsInitialState",
  ],
  examples: [
    {
      file: "StartState",
      title: "Start with a state",
      text: "`initialState` sets the state once, when the table first shows. After that, a person can change all of it. This table starts with a sort, a hidden column and low rows.",
    },
    {
      file: "SaveAndRestore",
      title: "Save and restore",
      text: "`exportState` returns the state, and `restoreState` restores it. Click Save. Sort or hide a column. Then click Restore. The state does not contain the rows or the open groups.",
    },
    {
      file: "OnlyChanges",
      title: "Save only the changes",
      text: "`exportState({ onlyChanges: true })` does not include a setting that has the default value of the table. The stored text stays short. If a person never moved a column, a new order in `columns` also reaches that person. Pass such a state to `initialState`. `restoreState` ignores a missing setting, so it does not restore a default.",
    },
    {
      file: "Views",
      title: "Switch between views",
      text: "`restoreState` changes only the parts that you pass. Give each view the same parts, also the empty ones, so nothing of the previous view stays.",
    },
    {
      file: "KeepInBrowser",
      title: "Remember the state",
      text: "After a change, store the state in the browser. At the next visit, pass it to `initialState`. If you change the order of the rows and load this page again, the table looks the same. Store only the parts that you want to keep. If a part of the stored state is damaged, for example the sort, the table ignores that part and uses the others.",
    },
  ],
} satisfies DataTableDoc;
