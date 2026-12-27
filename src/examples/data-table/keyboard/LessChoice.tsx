import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Bus {
  id: string;
  line: string;
  stop: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Bus>> = [
  { field: "line", headerName: "Line", hideable: false },
  { field: "stop", headerName: "Stop", sortable: false },
  { field: "minutes", headerName: "Leaves in minutes", type: "number" },
];

const BUSES: ReadonlyArray<Bus> = [
  { id: "1", line: "12", stop: "City Hall", minutes: 3 },
  { id: "2", line: "7", stop: "Museum", minutes: 8 },
  { id: "3", line: "12", stop: "Harbor", minutes: 14 },
  { id: "4", line: "31", stop: "Station", minutes: 21 },
];

export default function LessChoice() {
  return (
    <DataTable
      label="Next buses"
      rows={BUSES}
      columns={COLUMNS}
      disableColumnFilter
      disableColumnPinning
      disableColumnReorder
      disableColumnResize
      disableRowGrouping
      disableAggregation
      disablePivoting
      disableComputedColumns
      disableDensitySelector
      showToolbar
      hideFooter
    />
  );
}
