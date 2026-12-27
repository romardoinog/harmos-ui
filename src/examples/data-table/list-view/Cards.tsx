import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Room {
  id: string;
  name: string;
  seats: number;
  hasScreen: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Room>> = [
  { field: "name", headerName: "Room" },
  { field: "seats", headerName: "Seats", type: "number" },
  { field: "hasScreen", headerName: "Screen", type: "boolean" },
];

const ROOMS: ReadonlyArray<Room> = [
  { id: "1", name: "Garden", seats: 6, hasScreen: true },
  { id: "2", name: "Harbour", seats: 12, hasScreen: true },
  { id: "3", name: "Attic", seats: 4, hasScreen: false },
];

export default function Cards() {
  return (
    <DataTable
      label="Rooms"
      rows={ROOMS}
      columns={COLUMNS}
      layout="cards"
      hideFooter
    />
  );
}
