import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "clipboard",
  title: "Copy and paste",
  group: "Selection",
  order: 3,
  summary:
    "With Ctrl or Cmd and C, a person copies cells or rows. With Ctrl or Cmd and V, the person pastes them into `editable` columns. The text has the format of a spreadsheet, so a person can copy between HARMOS UI and Excel or Google Sheets.",
  api: ["DataTable"],
  props: [
    "onClipboardCopy",
    "clipboardCopyCellDelimiter",
    "ignoreValueFormatterDuringExport",
    "disableClipboardPaste",
    "onBeforeClipboardPasteStart",
    "onClipboardPasteStart",
    "onClipboardPasteEnd",
    "clipboardPasteOptions",
    "splitClipboardPastedText",
    "processRowUpdate",
  ],
  columnOptions: [
    "editable",
    "pastedValueParser",
    "valueParser",
    "valueSetter",
    "separator",
  ],
  methods: ["copySelection", "pasteText"],
  types: ["ClipboardPasteOptions", "ClipboardPasteEnd"],
  examples: [
    {
      file: "Copy",
      title: "Copy",
      text: "Select cells. Then press Ctrl or Cmd and C. Without several selected cells, the table copies the selected rows, or else the focused cell. `onClipboardCopy` gets the copied text. In a copy of rows or of several cells, the table puts an apostrophe before a text that starts like a formula, such as `=1+1`. Then a spreadsheet does not run it. A paste into the table removes the apostrophe.",
    },
    {
      file: "Paste",
      title: "Paste",
      text: "First, click the button to copy the text. Select one price. Then press Ctrl or Cmd and V. The paste starts at that cell and ignores a column that is not `editable`. The table saves each row with `processRowUpdate`. Without this function, the table stores all pasted rows in one step.",
    },
    {
      file: "Buttons",
      title: "Buttons to copy and paste",
      text: "`copySelection` does the same as Ctrl or Cmd and C, and `pasteText` pastes the text that you give it. Call both methods from a click. The browser can ask a person before the page reads the copied text. Select Ana and Ben. Then click Copy. Select the empty cell for Wednesday morning. Then click Paste.",
    },
    {
      file: "ReadText",
      title: "Read a pasted text",
      text: 'A number column does not understand a text such as "₱1,250.00". Convert it into a value with `pastedValueParser`. To keep the cell as it is, return undefined.',
    },
    {
      file: "NewRows",
      title: "Paste more rows than the table has",
      text: "`createRows` returns new rows for the part of the text below the last row. Set a new id for each row. Click the button to copy the three products. Select the last name. Then paste.",
    },
    {
      file: "CheckPaste",
      title: "Stop a paste",
      text: "`onBeforeClipboardPasteStart` gets the rows and cells of the text. To stop the paste, throw an error. The function can also wait, for example for the answer in a dialog.",
    },
  ],
} satisfies DataTableDoc;
