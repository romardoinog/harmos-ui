import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "edit-checks",
  title: "Checks and errors",
  group: "Editing",
  order: 2,
  summary:
    "Your app can check a value before the table saves it, and show the person the error. A column can also control how it reads a typed text and where it stores the value.",
  api: ["DataTable"],
  examples: [
    {
      file: "Check",
      title: "Check a value",
      text: "`preProcessEditCellProps` runs after each change in the editor. To stop the save, return an `error` text. The text shows above the cell until the value is correct. The function also checks a paste and a fill, and the table leaves out each cell with an `error`.",
    },
    {
      file: "ServerCheck",
      title: "Ask a server",
      text: "`preProcessEditCellProps` can also return a promise. A small circle turns while the check runs, and the save waits for it. To see the error, type `admin`.",
    },
    {
      file: "OtherFields",
      title: "Compare two fields",
      text: 'With `editMode="row"`, `otherFieldsProps` holds the values of the other open cells. If you set the last day before the first day, the row stays open.',
    },
    {
      file: "RejectedSave",
      title: "A save that fails",
      text: "If `processRowUpdate` throws an error, the cell stays open with the typed value. `onProcessRowUpdateError` gets the error, so you can show it. To see this, type an amount above 50,000.",
    },
    {
      file: "ParsedText",
      title: "Read a typed text",
      text: "`valueParser` converts the typed text into the value to save. The code becomes capital letters, and `₱2,400` becomes the number 2400. Without a `valueParser`, a number column refuses such a text.",
    },
    {
      file: "OwnPlace",
      title: "Store a value in another place",
      text: "`valueSetter` returns the row with the new value, here inside `address`. `valueGetter` reads the value from the same position.",
    },
  ],
  props: ["onProcessRowUpdateError", "processRowUpdate", "editMode"],
  columnOptions: [
    "preProcessEditCellProps",
    "valueParser",
    "valueSetter",
    "valueGetter",
    "editable",
  ],
  methods: ["setEditCellValue", "saveCellValues", "getRowWithUpdatedValues"],
  types: ["EditCellProps"],
} satisfies DataTableDoc;
