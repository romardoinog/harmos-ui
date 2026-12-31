import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Song {
  id: string;
  title: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Song>> = [
  { field: "title", headerName: "Song", editable: true },
  { field: "minutes", headerName: "Minutes", type: "number", editable: true },
];

const SONGS: ReadonlyArray<Song> = [
  { id: "1", title: "Morning Rain", minutes: 4 },
  { id: "2", title: "Paper Boats", minutes: 3 },
  { id: "3", title: "The Long Road", minutes: 6 },
];

export default function Buttons() {
  return (
    <DataTable
      label="Songs"
      rows={SONGS}
      columns={COLUMNS}
      showToolbar
      hideFooter
    />
  );
}
