import {
  type ColumnGroup,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Match {
  id: string;
  home: string;
  guest: string;
  date: string;
  hall: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Match>> = [
  { field: "home", headerName: "Home" },
  { field: "guest", headerName: "Guest" },
  { field: "date", headerName: "Date" },
  { field: "hall", headerName: "Hall" },
];

const GROUPS: ReadonlyArray<ColumnGroup> = [
  {
    groupId: "teams",
    headerName: "Teams (columns stay together)",
    children: [{ field: "home" }, { field: "guest" }],
  },
  {
    groupId: "place",
    headerName: "Place and time (columns are free)",
    freeReordering: true,
    children: [{ field: "date" }, { field: "hall" }],
  },
];

const MATCHES: ReadonlyArray<Match> = [
  {
    id: "1",
    home: "Harbour",
    guest: "Uptown",
    date: "7 March",
    hall: "North hall",
  },
  {
    id: "2",
    home: "Riverside",
    guest: "Harbour",
    date: "14 March",
    hall: "City arena",
  },
  {
    id: "3",
    home: "Uptown",
    guest: "Riverside",
    date: "21 March",
    hall: "School gym",
  },
];

export default function FreeReordering() {
  return (
    <DataTable
      label="Matches"
      rows={MATCHES}
      columns={COLUMNS}
      columnGroupingModel={GROUPS}
      hideFooter
    />
  );
}
