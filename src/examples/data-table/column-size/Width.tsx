import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Booking {
  id: string;
  room: string;
  guest: string;
  email: string;
  nights: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Booking>> = [
  { field: "room", headerName: "Room", width: 90 },
  { field: "guest", headerName: "Guest" },
  { field: "email", headerName: "Email" },
  { field: "nights", headerName: "Nights", type: "number", width: 100 },
];

const BOOKINGS: ReadonlyArray<Booking> = [
  {
    id: "1",
    room: "104",
    guest: "Ana Cruz",
    email: "ana@example.com",
    nights: 3,
  },
  {
    id: "2",
    room: "210",
    guest: "Ben Reyes",
    email: "ben@example.com",
    nights: 1,
  },
  {
    id: "3",
    room: "307",
    guest: "Carla Santos",
    email: "carla@example.com",
    nights: 7,
  },
];

export default function Width() {
  return (
    <DataTable
      label="Bookings"
      rows={BOOKINGS}
      columns={COLUMNS}
      layout="table"
      hideFooter
    />
  );
}
