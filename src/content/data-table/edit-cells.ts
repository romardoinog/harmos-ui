import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "edit-cells",
  title: "Your own editor",
  group: "Editing",
  order: 3,
  summary:
    "Show your own component in a cell while a person edits it, for example stars or buttons. If no column type has a suitable editor, use your own.",
  api: ["DataTable"],
  examples: [
    {
      file: "ChoicesByRow",
      title: "Other choices in each row",
      text: "First, check if the editor of a column type is sufficient. `valueOptions` can be a function, so each row shows only the cities of its own country.",
    },
    {
      file: "Stars",
      title: "A component as the editor",
      text: "`renderEditCell` returns the editor of a cell. Pass each new value to `setEditCellValue`. Enter saves it, and Escape restores the old one.",
    },
    {
      file: "SaveOnPick",
      title: "Save after one click",
      text: "`stopCellEditMode` saves the value and closes the editor. Wait for `setEditCellValue` before you call `stopCellEditMode`. If a check refuses the value, `setEditCellValue` resolves with false.",
    },
    {
      file: "OwnError",
      title: "Show the error yourself",
      text: "The table shows no message for your own editor. Show the `error` from the params in the cell. To see it, type 80.",
    },
  ],
  columnOptions: [
    "renderEditCell",
    "renderCell",
    "editable",
    "valueOptions",
    "preProcessEditCellProps",
    "valueParser",
  ],
  methods: [
    "setEditCellValue",
    "stopCellEditMode",
    "stopRowEditMode",
    "startCellEditMode",
  ],
  types: ["EditCellParams", "CellParams", "ValueOption"],
} satisfies DataTableDoc;
