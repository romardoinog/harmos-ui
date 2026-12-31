import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Shift {
  id: string;
  day: string;
  team: string;
  person: string;
  hours: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Shift>> = [
  { field: "day", headerName: "Day" },
  { field: "team", headerName: "Team" },
  { field: "person", headerName: "Person" },
  { field: "hours", headerName: "Hours", type: "number", width: 110 },
];

const SHIFTS: ReadonlyArray<Shift> = [
  { id: "1", day: "Monday", team: "Kitchen", person: "Ana", hours: 8 },
  { id: "2", day: "Monday", team: "Kitchen", person: "Ben", hours: 6 },
  { id: "3", day: "Monday", team: "Service", person: "Carla", hours: 8 },
  { id: "4", day: "Tuesday", team: "Kitchen", person: "Ana", hours: 4 },
  { id: "5", day: "Tuesday", team: "Service", person: "Dan", hours: 8 },
  { id: "6", day: "Tuesday", team: "Service", person: "Ella", hours: 5 },
];

export default function ColumnPerLevel() {
  return (
    <DataTable
      label="Shifts by day and team"
      rows={SHIFTS}
      columns={COLUMNS}
      rowGroupingColumnMode="multiple"
      defaultGroupingExpansionDepth={1}
      initialState={{
        rowGrouping: { model: ["day", "team"] },
        columns: { columnVisibilityModel: { day: false, team: false } },
      }}
      hideFooter
    />
  );
}
