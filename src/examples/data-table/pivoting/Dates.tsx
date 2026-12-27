import {
  DataTable,
  type DataTableColumn,
  type PivotModel,
} from "@romardoinog/harmos-ui-data-table";

interface Booking {
  id: string;
  room: string;
  start: Date;
  nights: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Booking>> = [
  { field: "room", headerName: "Room" },
  { field: "start", headerName: "Start", type: "date" },
  { field: "nights", headerName: "Nights", type: "number" },
];

const BOOKINGS: ReadonlyArray<Booking> = [
  { id: "1", room: "Garden", start: new Date(2025, 1, 10), nights: 3 },
  { id: "2", room: "Garden", start: new Date(2025, 4, 2), nights: 5 },
  { id: "3", room: "Garden", start: new Date(2026, 0, 20), nights: 2 },
  { id: "4", room: "Sea view", start: new Date(2025, 2, 14), nights: 7 },
  { id: "5", room: "Sea view", start: new Date(2026, 1, 6), nights: 4 },
  { id: "6", room: "Sea view", start: new Date(2026, 5, 18), nights: 6 },
];

const NIGHTS_BY_QUARTER: PivotModel = {
  rows: [{ field: "room" }],
  columns: [
    { field: "start-year", sort: "asc" },
    { field: "start-quarter", sort: "asc" },
  ],
  values: [{ field: "nights", aggFunc: "sum" }],
};

export default function Dates() {
  return (
    <DataTable
      label="Nights by quarter"
      rows={BOOKINGS}
      columns={COLUMNS}
      initialState={{ pivoting: { model: NIGHTS_BY_QUARTER, active: true } }}
      hideFooter
    />
  );
}
