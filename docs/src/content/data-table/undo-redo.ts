import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "undo-redo",
  title: "Undo and redo",
  group: "Editing",
  order: 4,
  summary:
    "A person can undo an edit, a paste or a fill, and redo it. The history works in every table with cells that a person can edit.",
  api: ["DataTable", "UndoButton", "RedoButton"],
  examples: [
    {
      file: "Buttons",
      title: "Buttons and keys",
      text: "If a column is `editable`, `showToolbar` shows the two buttons. Change a cell. Then press Ctrl+Z, or Cmd+Z on a Mac. To redo the change, add Shift. An undo also changes a row that a filter or another page hides.",
    },
    {
      file: "Steps",
      title: "Limit the steps",
      text: "`historyStackSize` sets how many changes a person can undo, here two. The value 0 disables the history. `onUndo` and `onRedo` run after each step.",
    },
    {
      file: "OwnToolbar",
      title: "Your own toolbar",
      text: "Put `UndoButton` and `RedoButton` in your own toolbar. `history.clear` removes all steps, but the changes stay. The text shows the number of changes that a person can undo.",
    },
    {
      file: "OwnStep",
      title: "Your own step",
      text: "The table does not record a change that your code makes. Before you change the rows, pass a step to `history.add`. One undo then restores all the old prices.",
    },
  ],
  props: ["historyStackSize", "onUndo", "onRedo", "showToolbar"],
  methods: [
    "history.undo",
    "history.redo",
    "history.canUndo",
    "history.canRedo",
    "history.add",
    "history.clear",
  ],
  types: ["HistoryStep"],
} satisfies DataTableDoc;
