import { useSnackbar } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Shift {
  id: string;
  day: string;
  person: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Shift>> = [
  { field: "day", headerName: "Day" },
  {
    field: "person",
    headerName: "Person",
    type: "singleSelect",
    editable: true,
    valueOptions: ["Ana", "Ben", "Carla", "Dan"],
  },
];

const SHIFTS: ReadonlyArray<Shift> = [
  { id: "1", day: "Monday", person: "Ana" },
  { id: "2", day: "Tuesday", person: "Ben" },
  { id: "3", day: "Wednesday", person: "Carla" },
  { id: "4", day: "Thursday", person: "Ana" },
];

export default function Steps() {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <DataTable
      label="Shifts"
      rows={SHIFTS}
      columns={COLUMNS}
      showToolbar
      hideFooter
      historyStackSize={2}
      onUndo={() => enqueueSnackbar({ message: "The change is undone." })}
      onRedo={() => enqueueSnackbar({ message: "The change is back." })}
    />
  );
}
