import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Trip {
  id: string;
  from: string;
  to: string;
  driver: string;
  seats: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Trip>> = [
  { field: "from", headerName: "From" },
  { field: "to", headerName: "To" },
  { field: "driver", headerName: "Driver" },
  { field: "seats", headerName: "Free seats", type: "number" },
];

const TRIPS: ReadonlyArray<Trip> = [
  { id: "1", from: "Manila", to: "Baguio", driver: "Ana Cruz", seats: 4 },
  { id: "2", from: "Cebu", to: "Moalboal", driver: "Ben Reyes", seats: 11 },
  { id: "3", from: "Davao", to: "Tagum", driver: "Carla Santos", seats: 2 },
];

export default function Drag() {
  return <DataTable label="Trips" rows={TRIPS} columns={COLUMNS} hideFooter />;
}
