import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Room {
  id: string;
  name: string;
  floor: number;
  seats: number;
  equipment: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Room>> = [
  { field: "name", headerName: "Room", disableReorder: true },
  { field: "floor", headerName: "Floor", type: "number" },
  { field: "seats", headerName: "Seats", type: "number" },
  { field: "equipment", headerName: "Equipment" },
];

const ROOMS: ReadonlyArray<Room> = [
  { id: "1", name: "Mayon", floor: 2, seats: 8, equipment: "Screen" },
  { id: "2", name: "Taal", floor: 2, seats: 4, equipment: "Whiteboard" },
  { id: "3", name: "Apo", floor: 5, seats: 20, equipment: "Projector" },
];

export default function FixedColumn() {
  return <DataTable label="Rooms" rows={ROOMS} columns={COLUMNS} hideFooter />;
}
