import {
  DataTable,
  type DataTableColumn,
  type RowHeightParams,
} from "@romardoinog/harmos-ui-data-table";

interface Session {
  id: string;
  time: string;
  title: string;
  isKeynote: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Session>> = [
  { field: "time", headerName: "Time", width: 110 },
  {
    field: "title",
    headerName: "Session",
    flex: 1,
    cellClassName: ({ row }) => (row.isKeynote ? "text-lg font-medium" : ""),
  },
];

const SESSIONS: ReadonlyArray<Session> = [
  { id: "1", time: "09:00", title: "Cities and water", isKeynote: true },
  { id: "2", time: "10:00", title: "Maps for buses", isKeynote: false },
  { id: "3", time: "11:00", title: "Trees on roofs", isKeynote: false },
  { id: "4", time: "13:00", title: "Homes for everyone", isKeynote: true },
  { id: "5", time: "14:00", title: "Safer crossings", isKeynote: false },
];

function getSessionHeight({ row, densityFactor }: RowHeightParams<Session>) {
  return row.isKeynote ? 88 * densityFactor : null;
}

export default function HeightPerRow() {
  return (
    <DataTable
      label="Sessions"
      rows={SESSIONS}
      columns={COLUMNS}
      getRowHeight={getSessionHeight}
      hideFooter
    />
  );
}
