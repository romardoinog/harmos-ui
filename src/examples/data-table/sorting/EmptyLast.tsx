import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  type SortComparator,
  type SortDirection,
} from "@romardoinog/harmos-ui-data-table";

interface Runner {
  id: string;
  name: string;
  club: string;
  minutes: number | null;
}

/** Keeps the runners without a time at the end in both directions. */
function compareTimes(direction: SortDirection): SortComparator {
  const sign = direction === "asc" ? 1 : -1;
  return (a, b) => {
    if (a == null || b == null) return Number(a == null) - Number(b == null);
    return (Number(a) - Number(b)) * sign;
  };
}

const COLUMNS: ReadonlyArray<DataTableColumn<Runner>> = [
  { field: "name", headerName: "Runner" },
  { field: "club", headerName: "Club" },
  {
    field: "minutes",
    headerName: "Minutes",
    type: "number",
    getSortComparator: compareTimes,
  },
];

const RUNNERS: ReadonlyArray<Runner> = [
  { id: "1", name: "Paolo Cruz", club: "Harbour Run", minutes: 52 },
  { id: "2", name: "Rina Abad", club: "City Milers", minutes: null },
  { id: "3", name: "Samuel Ong", club: "City Milers", minutes: 47 },
  { id: "4", name: "Tala Ramos", club: "Harbour Run", minutes: null },
  { id: "5", name: "Vic Salazar", club: "Hill Club", minutes: 61 },
];

const FASTEST_FIRST: DataTableInitialState = {
  sorting: { sortModel: [{ field: "minutes", sort: "asc" }] },
};

export default function EmptyLast() {
  return (
    <DataTable
      label="Race results"
      rows={RUNNERS}
      columns={COLUMNS}
      initialState={FASTEST_FIRST}
      hideFooter
    />
  );
}
