import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type RowSelectionModel,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: string;
  name: string;
  owner: string;
  hours: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "name", headerName: "Task", hideable: false },
  { field: "owner", headerName: "Owner" },
  { field: "hours", headerName: "Hours", type: "number", width: 110 },
];

const OWNERS = ["Ana", "Ben", "Carla", "Dan"] as const;

const TASKS: ReadonlyArray<Task> = Array.from({ length: 12 }, (_, index) => ({
  id: String(index + 1),
  name: `Task ${index + 1}`,
  owner: OWNERS[index % OWNERS.length] ?? "Ana",
  hours: (index * 7) % 12,
}));

const NO_SELECTION: RowSelectionModel = { type: "include", ids: new Set() };

export default function Toolbar() {
  const [selection, setSelection] = useState(NO_SELECTION);
  const count = selection.ids.size;
  return (
    <DataTable
      label="Tasks"
      rows={TASKS}
      columns={COLUMNS}
      showToolbar
      checkboxSelection
      // "Select all" then lists every id, so the size of `ids` is the number of rows.
      disableRowSelectionExcludeModel
      rowSelectionModel={selection}
      onRowSelectionModelChange={setSelection}
      initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
      pageSizeOptions={[5, 10]}
      toolbarActions={
        <Button variant="contained" disabled={count === 0}>
          Assign {count}
        </Button>
      }
    />
  );
}
