import { useRef, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type RowId,
  type RowOrderChange,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Step {
  id: string;
  name: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Step>> = [
  { field: "name", headerName: "Step", sortable: false },
  { field: "minutes", headerName: "Minutes", type: "number", sortable: false },
];

const STEPS: ReadonlyArray<Step> = [
  { id: "wash", name: "Wash the rice", minutes: 5 },
  { id: "cut", name: "Cut the onions", minutes: 8 },
  { id: "fry", name: "Fry the garlic", minutes: 4 },
  { id: "serve", name: "Serve", minutes: 2 },
];

/** Stands for the request to your server. */
async function saveOrder(ids: ReadonlyArray<RowId>) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return ids.join(", ");
}

export default function SaveOrder() {
  const apiRef = useDataTableApiRef<Step>();
  const [message, setMessage] = useState("Move a step.");
  const saveCount = useRef(0);

  async function handleChange({ row, targetIndex }: RowOrderChange<Step>) {
    saveCount.current += 1;
    const save = saveCount.current;
    setMessage(`Saving: ${row?.name ?? "step"} to place ${targetIndex + 1}`);
    const order = await saveOrder(apiRef.current?.getAllRowIds() ?? []);
    // An older save can end after a newer one starts, so only the last one reports.
    if (save === saveCount.current) setMessage(`Saved: ${order}`);
  }

  return (
    <>
      <DataTable
        label="Steps"
        apiRef={apiRef}
        rows={STEPS}
        columns={COLUMNS}
        rowReordering
        onRowOrderChange={handleChange}
        hideFooter
      />
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </>
  );
}
