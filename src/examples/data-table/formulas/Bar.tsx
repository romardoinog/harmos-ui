import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Trip {
  id: string;
  route: string;
  km: number;
  hours: number;
  speed: number | string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Trip>> = [
  { field: "route", headerName: "Route" },
  { field: "km", headerName: "Kilometers", type: "number", editable: true },
  { field: "hours", headerName: "Hours", type: "number", editable: true },
  {
    field: "speed",
    headerName: "Km per hour",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const TRIPS: ReadonlyArray<Trip> = [
  {
    id: "1",
    route: "Manila to Baguio",
    km: 250,
    hours: 5,
    speed: "=ROUND(km / hours, 1)",
  },
  {
    id: "2",
    route: "Cebu to Moalboal",
    km: 89,
    hours: 3,
    speed: "=ROUND(km / hours, 1)",
  },
  {
    id: "3",
    route: "Davao to Mati",
    km: 165,
    hours: 3.5,
    speed: "=ROUND(km / hours, 1)",
  },
];

export default function Bar() {
  return (
    <DataTable
      label="Trips"
      rows={TRIPS}
      columns={COLUMNS}
      showFormulaBar
      hideFooter
    />
  );
}
