import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  type ComputedColumnsModel,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Run {
  id: string;
  day: string;
  km: number;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Run>> = [
  { field: "day", headerName: "Day" },
  { field: "km", headerName: "Kilometers", type: "number", editable: true },
  { field: "minutes", headerName: "Minutes", type: "number", editable: true },
];

const RUNS: ReadonlyArray<Run> = [
  { id: "1", day: "Monday", km: 5, minutes: 31 },
  { id: "2", day: "Wednesday", km: 8, minutes: 52 },
  { id: "3", day: "Saturday", km: 12, minutes: 81 },
];

const DEFAULT_MODEL: ComputedColumnsModel = [
  {
    field: "pace",
    headerName: "Minutes per km",
    formula: "=minutes / km",
    type: "number",
    numberFormat: { maximumFractionDigits: 1 },
  },
];

export default function Controlled() {
  const [model, setModel] = useState(DEFAULT_MODEL);
  return (
    <>
      <DataTable
        label="Runs"
        rows={RUNS}
        columns={COLUMNS}
        computedColumns={model}
        onComputedColumnsChange={setModel}
        showToolbar
        hideFooter
      />
      <p className="text-sm text-muted">
        {model.map((column) => column.headerName).join(", ") ||
          "No computed column"}
      </p>
      <Button
        size="small"
        variant="outlined"
        onClick={() => setModel(DEFAULT_MODEL)}
      >
        Reset
      </Button>
    </>
  );
}
