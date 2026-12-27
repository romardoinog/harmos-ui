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
  { field: "place", headerName: "Place", width: 150 },
  {
    field: "keys",
    headerName: "Keys",
    minWidth: 220,
    cellClassName: "font-medium",
  },
  { field: "action", headerName: "What they do", minWidth: 320, flex: 1 },
];

const KEYS: ReadonlyArray<readonly [string, string, string]> = [
  ["Table", "Tab", "Enters the table, and leaves it again"],
  ["Cell", "Arrow keys", "Move to the next cell"],
  ["Cell", "Up in the first row", "Goes to the title of the column"],
  ["Cell", "Home / End", "First or last cell of the row"],
  ["Cell", "Ctrl + Home / End", "First or last cell of the page"],
  ["Cell", "Page Up / Page Down", "Move by one view"],
  ["Cell", "Space", "Moves one view down"],
  ["Cell", "Enter", "Clicks the row, if the table has onRowClick"],
  ["Cell", "Ctrl + Enter", "Opens or closes the detail panel"],
  ["Cell", "Alt + Left / Right", "Moves the column"],
  ["Cell", "Alt + Up / Down", "Moves the row, with rowReordering"],
  ["Cell", "Alt + Home / End", "Moves the row to the start or the end"],
  ["Group", "Space", "Opens or closes the group"],
  ["Buttons", "Left / Right", "Move between the buttons of a cell"],
  ["Title", "Arrow keys, Home, End", "Move to another title or to the cells"],
  ["Title", "Enter", "Sorts by the column"],
  ["Title", "Shift + Enter", "Adds the column to the sort"],
  ["Title", "Ctrl + Enter", "Opens the column menu"],
  ["Title", "Alt + Left / Right", "Moves the column"],
  ["Title", "Alt + Home / End", "Moves the column to the start or the end"],
  ["Title", "Alt + Shift + Left / Right", "Changes the width by 10 pixels"],
  ["Title filter", "Enter, F2 or a letter", "Goes into the field"],
  ["Title filter", "Escape", "Goes back out of the field"],
  ["Title filter", "Ctrl + Enter", "Opens the list of operators"],
  ["Toolbar", "Left / Right", "Move between the buttons"],
  ["Toolbar", "Home / End", "First or last button"],
  ["Search", "Escape", "Empties the search box, then closes it"],
  ["Dropdown", "Escape", "Closes the dropdown"],
  ["Columns dropdown", "Up / Down on a handle", "Moves the column"],
  ["List of values", "Enter", "Adds the typed value to the filter"],
  ["List of values", "Backspace", "Removes the last value"],
  ["Drag", "Escape", "Ends the drag without a change"],
];

const SHORTCUTS: ReadonlyArray<Shortcut> = KEYS.map(
  ([place, keys, action], id) => ({ id, place, keys, action }),
);

const SLOTS: DataTableSlots = { toolbar: QuickFilter };

export default function MoveKeys() {
  return (
    <DataTable
      label="Keys to move and to change columns"
      rows={SHORTCUTS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      pagination={false}
      hideFooter
    />
  );
}
