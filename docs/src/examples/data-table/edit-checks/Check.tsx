import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Room {
  id: string;
  name: string;
  seats: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Room>> = [
  { field: "name", headerName: "Room" },
  {
    field: "seats",
    headerName: "Seats",
    type: "number",
    editable: true,
    preProcessEditCellProps: ({ props }) => {
      const seats = props.value;
      const isValid = Number.isInteger(seats) && Number(seats) > 0;
      return {
        ...props,
        error: isValid ? null : "Use a whole number above 0.",
      };
    },
  },
];

const ROOMS: ReadonlyArray<Room> = [
  { id: "1", name: "Sampaguita", seats: 12 },
  { id: "2", name: "Narra", seats: 40 },
  { id: "3", name: "Ilang-Ilang", seats: 8 },
];

export default function Check() {
  return <DataTable label="Rooms" rows={ROOMS} columns={COLUMNS} hideFooter />;
}
