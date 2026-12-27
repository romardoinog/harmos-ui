import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Shift {
  id: string;
  day: string;
  morning: string;
  evening: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Shift>> = [
  { field: "day", headerName: "Day" },
  { field: "morning", headerName: "Morning" },
  { field: "evening", headerName: "Evening" },
];

const SHIFTS: ReadonlyArray<Shift> = [
  { id: "1", day: "Monday", morning: "Ana", evening: "Ben" },
  { id: "2", day: "Tuesday", morning: "Carla", evening: "Dan" },
  { id: "3", day: "Wednesday", morning: "Ben", evening: "Ella" },
  { id: "4", day: "Thursday", morning: "Dan", evening: "Ana" },
  { id: "5", day: "Friday", morning: "Ella", evening: "Carla" },
];

export default function Basic() {
  return (
    <DataTable
      label="Shifts"
      rows={SHIFTS}
      columns={COLUMNS}
      cellSelection
      hideFooter
    />
  );
}
