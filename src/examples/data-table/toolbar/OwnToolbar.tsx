import {
  ColumnsPanelTrigger,
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  FilterPanelTrigger,
  QuickFilter,
  Toolbar,
} from "@romardoinog/harmos-ui-data-table";

interface Song {
  id: string;
  title: string;
  artist: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Song>> = [
  { field: "title", headerName: "Song" },
  { field: "artist", headerName: "Artist" },
  { field: "minutes", headerName: "Minutes", type: "number" },
];

const SONGS: ReadonlyArray<Song> = [
  { id: "1", title: "Morning Rain", artist: "The Lanterns", minutes: 4 },
  { id: "2", title: "Paper Boats", artist: "Mila Santos", minutes: 3 },
  { id: "3", title: "Long Way Home", artist: "The Lanterns", minutes: 5 },
  { id: "4", title: "City Lights", artist: "North Pier", minutes: 4 },
  { id: "5", title: "Second Summer", artist: "Mila Santos", minutes: 6 },
];

function SongToolbar() {
  return (
    <Toolbar aria-label="Songs">
      <QuickFilter placeholder="Find a song" />
      <FilterPanelTrigger />
      <ColumnsPanelTrigger />
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: SongToolbar };

export default function OwnToolbar() {
  return (
    <DataTable
      label="Songs"
      rows={SONGS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
