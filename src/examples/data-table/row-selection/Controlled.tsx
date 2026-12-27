import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type RowSelectionModel,
} from "@romardoinog/harmos-ui-data-table";

interface Guest {
  id: string;
  name: string;
  table: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Guest>> = [
  { field: "name", headerName: "Guest" },
  { field: "table", headerName: "Table", type: "number" },
];

const GUESTS: ReadonlyArray<Guest> = [
  { id: "1", name: "Dan", table: 1 },
  { id: "2", name: "Ella", table: 1 },
  { id: "3", name: "Felix", table: 2 },
  { id: "4", name: "Grace", table: 3 },
];

const NOBODY: RowSelectionModel = { type: "include", ids: new Set() };

function countSelected({ type, ids }: RowSelectionModel) {
  return type === "include" ? ids.size : GUESTS.length - ids.size;
}

export default function Controlled() {
  const [selection, setSelection] = useState<RowSelectionModel>({
    type: "include",
    ids: new Set(["2"]),
  });
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outlined" onClick={() => setSelection(NOBODY)}>
          Clear
        </Button>
        <span className="text-sm text-muted">
          Type: {selection.type}. Selected: {countSelected(selection)}
        </span>
      </div>
      <DataTable
        label="Guests"
        rows={GUESTS}
        columns={COLUMNS}
        checkboxSelection
        rowSelectionModel={selection}
        onRowSelectionModelChange={setSelection}
        hideFooter
      />
    </>
  );
}
