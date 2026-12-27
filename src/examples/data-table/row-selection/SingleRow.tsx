import { useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type RowSelectionModel,
} from "@romardoinog/harmos-ui-data-table";

interface Branch {
  id: string;
  city: string;
  address: string;
  hours: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Branch>> = [
  { field: "city", headerName: "City" },
  { field: "address", headerName: "Address" },
];

const BRANCHES: ReadonlyArray<Branch> = [
  { id: "1", city: "Manila", address: "48 Rizal Avenue", hours: "8 to 17" },
  { id: "2", city: "Cebu", address: "7 Luna Road", hours: "9 to 18" },
  { id: "3", city: "Davao", address: "30 Palma Street", hours: "8 to 16" },
];

export default function SingleRow() {
  const [selection, setSelection] = useState<RowSelectionModel>({
    type: "include",
    ids: new Set(["1"]),
  });
  const branch = BRANCHES.find(({ id }) => selection.ids.has(id)) ?? null;
  return (
    <>
      <DataTable
        label="Branches"
        rows={BRANCHES}
        columns={COLUMNS}
        disableMultipleRowSelection
        rowSelectionModel={selection}
        onRowSelectionModelChange={setSelection}
        hideFooter
      />
      <p role="status" className="text-sm">
        {branch == null
          ? "Select a branch."
          : `${branch.city} is open from ${branch.hours}.`}
      </p>
    </>
  );
}
