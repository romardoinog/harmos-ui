import { useState } from "react";
import { Typography } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Song {
  id: string;
  title: string;
  artist: string;
  length: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Song>> = [
  {
    field: "title",
    headerName: "Title",
    width: 240,
    minWidth: 120,
    maxWidth: 360,
  },
  { field: "artist", headerName: "Artist", width: 180 },
  { field: "length", headerName: "Length", width: 100, resizable: false },
];

const SONGS: ReadonlyArray<Song> = [
  { id: "1", title: "Morning ferry", artist: "Isla Verde", length: "3:42" },
  { id: "2", title: "Rain on the roof", artist: "Mara Lim", length: "4:10" },
  {
    id: "3",
    title: "Last jeepney home",
    artist: "The Tricycles",
    length: "2:58",
  },
];

export default function Resize() {
  const [message, setMessage] = useState("Drag the edge of a title.");
  return (
    <>
      <DataTable
        label="Songs"
        rows={SONGS}
        columns={COLUMNS}
        onColumnWidthChange={({ field, width }) =>
          setMessage(`${field} is now ${Math.round(width)} pixels wide.`)
        }
        layout="table"
        hideFooter
      />
      <Typography variant="body2" color="muted">
        {message}
      </Typography>
    </>
  );
}
