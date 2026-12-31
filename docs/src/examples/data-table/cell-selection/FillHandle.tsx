import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Cost {
  id: string;
  name: string;
  january: number | null;
  february: number | null;
  march: number | null;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Cost>> = [
  { field: "name", headerName: "Cost" },
  { field: "january", headerName: "January", type: "number", editable: true },
  { field: "february", headerName: "February", type: "number", editable: true },
  { field: "march", headerName: "March", type: "number", editable: true },
];

const COSTS: ReadonlyArray<Cost> = [
  { id: "1", name: "Rent", january: 18000, february: null, march: null },
  { id: "2", name: "Internet", january: 1699, february: null, march: null },
  { id: "3", name: "Cleaning", january: 3200, february: null, march: null },
];

export default function FillHandle() {
  return (
    <DataTable
      label="Costs"
      rows={COSTS}
      columns={COLUMNS}
      cellSelection
      cellSelectionFillHandle
      hideFooter
    />
  );
}
