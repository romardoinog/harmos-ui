import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  QuickFilter,
} from "@romardoinog/harmos-ui-data-table";

interface Shortcut {
  id: number;
  place: string;
  keys: string;
  action: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Shortcut>> = [
  { field: "place", headerName: "Place", width: 170 },
  {
    field: "keys",
    headerName: "Keys",
    minWidth: 220,
    cellClassName: "font-medium",
  },
  { field: "action", headerName: "What they do", minWidth: 320, flex: 1 },
];

const KEYS: ReadonlyArray<readonly [string, string, string]> = [
  ["Selection", "Shift + Space", "Selects the row, or the cell"],
  ["Selection", "Shift + arrow keys", "Selects more rows or cells"],
  ["Selection", "Ctrl + A", "Selects everything"],
  ["Selection", "Ctrl + C", "Copies the selection"],
  ["Selection", "Ctrl + V", "Pastes into the editable cells"],
  ["Selection", "Ctrl + D", "Fills the selected cells down"],
  ["Selection", "Ctrl + R", "Fills the selected cells to the right"],
  ["Cell", "Enter, F2 or a letter", "Starts the edit"],
  ["Cell", "Backspace / Delete", "Empties the cell and starts the edit"],
  ["Editor", "Enter", "Saves and moves one row down"],
  ["Editor", "Tab / Shift + Tab", "Saves and moves to the next cell"],
  ["Editor", "Escape", "Ends the edit without a change"],
  ["Long text", "Shift + Enter", "Starts a new line"],
  ["Several values", "Ctrl + Enter", "Adds or removes the option"],
  ["Formula", "Up / Down", "Chooses a suggestion"],
  ["Formula", "Enter / Tab", "Takes the suggestion"],
  ["Formula", "Escape", "Closes the suggestions"],
  ["Formula bar", "Enter", "Saves and moves one row down"],
  ["Formula bar", "Tab", "Saves and moves to the next cell"],
  ["Formula bar", "Escape", "Ends the edit without a change"],
  ["Computed column", "Ctrl + Enter", "Saves the formula of the column"],
  ["Table", "Ctrl + Z", "Takes back the last change"],
  ["Table", "Ctrl + Shift + Z, Ctrl + Y", "Repeats the change"],
];

const SHORTCUTS: ReadonlyArray<Shortcut> = KEYS.map(
  ([place, keys, action], id) => ({ id, place, keys, action }),
);

const SLOTS: DataTableSlots = { toolbar: QuickFilter };

export default function EditKeys() {
  return (
    <DataTable
      label="Keys to select and to edit"
      rows={SHORTCUTS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      pagination={false}
      hideFooter
    />
  );
}
