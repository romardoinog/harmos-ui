import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Song {
  id: string;
  title: string;
  length: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Song>> = [
  { field: "title", headerName: "Song", sortable: false },
  { field: "length", headerName: "Length", sortable: false },
];

const SONGS: ReadonlyArray<Song> = [
  { id: "1", title: "Morning train", length: "3:12" },
  { id: "2", title: "Paper boats", length: "4:05" },
  { id: "3", title: "North window", length: "2:48" },
  { id: "4", title: "Last ferry", length: "5:20" },
];

export default function Basic() {
  return (
    <DataTable
      label="Songs"
      rows={SONGS}
      columns={COLUMNS}
      rowReordering
      hideFooter
    />
  );
}
