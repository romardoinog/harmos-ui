import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Room {
  id: string;
  name: string;
  building: string;
  seats: number;
  hasScreen: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Room>> = [
  { field: "name", headerName: "Room" },
  {
    field: "building",
    headerName: "Building",
    type: "singleSelect",
    valueOptions: ["North", "South"],
  },
  { field: "seats", headerName: "Seats", type: "number" },
  { field: "hasScreen", headerName: "Screen", type: "boolean" },
];

const ROOMS: ReadonlyArray<Room> = [
  { id: "1", name: "Acacia", building: "North", seats: 6, hasScreen: true },
  { id: "2", name: "Bamboo", building: "North", seats: 14, hasScreen: false },
  { id: "3", name: "Cedar", building: "South", seats: 8, hasScreen: true },
  { id: "4", name: "Dao", building: "South", seats: 30, hasScreen: true },
  { id: "5", name: "Ebony", building: "South", seats: 4, hasScreen: false },
];

export default function Basic() {
  return (
    <DataTable
      label="Meeting rooms"
      rows={ROOMS}
      columns={COLUMNS}
      headerFilters
      hideFooter
    />
  );
}
