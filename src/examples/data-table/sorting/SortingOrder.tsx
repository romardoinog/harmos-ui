import {
  DataTable,
  type DataTableColumn,
  type SortDirection,
} from "@romardoinog/harmos-ui-data-table";

interface Song {
  id: string;
  title: string;
  artist: string;
  plays: number;
}

/** Without null, a click never removes the sort. */
const TWO_DIRECTIONS: ReadonlyArray<SortDirection> = ["asc", "desc"];

const COLUMNS: ReadonlyArray<DataTableColumn<Song>> = [
  { field: "title", headerName: "Title" },
  { field: "artist", headerName: "Artist" },
  {
    field: "plays",
    headerName: "Plays",
    type: "number",
    sortingOrder: ["desc", "asc", null],
  },
];

const SONGS: ReadonlyArray<Song> = [
  { id: "1", title: "Morning Train", artist: "The Harbour", plays: 1840 },
  { id: "2", title: "Paper Boats", artist: "Isla Reyes", plays: 9210 },
  { id: "3", title: "Quiet Street", artist: "Northside", plays: 430 },
  { id: "4", title: "Second Summer", artist: "Isla Reyes", plays: 5075 },
];

export default function SortingOrder() {
  return (
    <DataTable
      label="Songs"
      rows={SONGS}
      columns={COLUMNS}
      sortingOrder={TWO_DIRECTIONS}
      hideFooter
    />
  );
}
