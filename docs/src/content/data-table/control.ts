import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "control",
  title: "Control from outside",
  group: "Customization",
  order: 5,
  summary:
    "Your buttons can call the methods of the table, and your app can listen to its events. For one action, use a method. To control a part of the state, use a prop such as `sortModel`.",
  api: ["DataTable", "useDataTableApiRef"],
  props: [
    "apiRef",
    "onStateChange",
    "onRowClick",
    "onRowDoubleClick",
    "onCellClick",
    "onCellDoubleClick",
    "onCellKeyDown",
  ],
  methods: [
    "subscribeEvent",
    "getState",
    "getCellParams",
    "getCellValue",
    "showPanel",
    "hidePanel",
    "setCellFocus",
    "setColumnHeaderFocus",
    "scrollToIndexes",
    "scroll",
    "getScrollPosition",
    "getCellElement",
    "getRowElement",
    "getColumnHeaderElement",
  ],
  types: [
    "DataTableApi",
    "DataTableEvents",
    "DataTableState",
    "EventHandler",
    "TableDomEvent",
    "CellParams",
    "RowClickParams",
    "RowParams",
  ],
  examples: [
    {
      file: "Methods",
      title: "Call a method",
      text: "Create a ref with `useDataTableApiRef`. Pass the ref to `apiRef`. The ref is null during the first render, so call the methods in an event handler or an effect. A table with formulas or computed columns loads their code first. Its ref stays null until that code has loaded, so an effect of the first render still reads null. Check the ref before each call. Inside a slot, use `useDataTable` instead.",
    },
    {
      file: "Clicks",
      title: "Clicks and keys",
      text: "`onRowClick` gets the row that a person clicks, or opens with the Enter key. A click on a button or a link in the row does not count. `onCellClick`, `onCellDoubleClick` and `onCellKeyDown` give you the cell.",
    },
    {
      file: "Events",
      title: "Listen to an event",
      text: "`subscribeEvent` takes the name of an event and your function. It returns a function that ends the subscription. Return that function from the effect. `EventHandler` is the type of your function, and `DataTableEvents` lists what each event sends. To run your function before the table acts, pass `{ isFirst: true }` as the third argument. If the switch is off, the text does not change when you sort.",
    },
    {
      file: "StopDefault",
      title: "Stop what the table does",
      text: "If you set `event.defaultTablePrevented` in a callback, the table does not do its own action. Double-click a guest to change the name. On a fixed seat, the double-click does nothing. The keys still start an edit there. To block every way to edit, use `isCellEditable`.",
    },
    {
      file: "WatchState",
      title: "Watch the whole state",
      text: "`onStateChange` runs after every change, also while a person scrolls, so keep it fast. Read the parts that you need. If you need only one part, use its callback, for example `onSortModelChange`.",
    },
    {
      file: "GoToRow",
      title: "Go to a cell",
      text: "`setCellFocus` scrolls to a cell and gives it the focus. `scrollToIndexes` only scrolls, and takes the positions of the row and the column. A cell must be on the current page.",
    },
  ],
} satisfies DataTableDoc;
