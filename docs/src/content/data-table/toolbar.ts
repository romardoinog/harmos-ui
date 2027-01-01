import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "toolbar",
  title: "Toolbar",
  group: "Components",
  order: 2,
  summary:
    "The toolbar is above the table and has the search, the dropdown buttons, the Sort button and the export. Its default buttons show only icons, and a tooltip gives the name of each button. Above cards, the toolbar is one row, and the More button holds the density, the export and the other buttons that do not fit. Add your own buttons to it, or build another toolbar from the same parts.",
  api: [
    "Toolbar",
    "ToolbarButton",
    "QuickFilter",
    "ColumnsPanelTrigger",
    "FilterPanelTrigger",
    "PivotPanelTrigger",
    "ComputedColumnsPanelTrigger",
    "DensityMenu",
    "ExportMenu",
    "ExportCsvTrigger",
    "ExportExcelTrigger",
    "ExportPrintTrigger",
    "UndoButton",
    "RedoButton",
  ],
  props: ["showToolbar", "toolbarActions", "slots"],
  methods: [
    "showPanel",
    "hidePanel",
    "showFilterPanel",
    "setQuickFilterValues",
    "setDensity",
    "exportDataAsCsv",
    "exportDataAsExcel",
    "exportDataAsPrint",
  ],
  types: ["DataTableSlots", "PanelName"],
  examples: [
    {
      file: "Actions",
      title: "Add a button",
      text: "Set `showToolbar`. Pass your button to `toolbarActions`. Your button stands after the buttons of the table and before the search. Above cards on a table that is narrower than 480 pixels, it stands in the popover of the More button. There, a press on your button closes More, if the button is a direct child of `toolbarActions` or of a fragment. A button inside another element keeps More open. More also stays open after a press on a disabled button, and if `toolbarActions` hold a field, a checkbox, a switch or a button with its own popup. Keep a dialog with its own `open` state outside of `toolbarActions`, because the closed More removes its content from the page.",
    },
    {
      file: "OwnToolbar",
      title: "Choose the parts",
      text: "Put the necessary parts into a `Toolbar`. Pass that component to `slots.toolbar`. The parts find their table without help. Keep `showToolbar`, because it also shows your toolbar.",
    },
    {
      file: "OwnButton",
      title: "Your own button",
      text: "`ToolbarButton` looks like the other buttons, and the arrow keys reach it. `useDataTable` returns the methods of the table. `useDataTableValue` reads one value. If the value changes, the button renders again.",
    },
    {
      file: "ExportButtons",
      title: "Change a part",
      text: "Each trigger takes the props of a `Button`. If you pass children, they replace the text of the button. An export trigger also takes `options`, for example the name of the file. To download two of the three columns, click the first button.",
    },
    {
      file: "SelectionToolbar",
      title: "Another toolbar for selected rows",
      text: "A toolbar can change with the state of the table. If you select a message, the number of selected rows and a delete button replace the search.",
    },
  ],
} satisfies DataTableDoc;
