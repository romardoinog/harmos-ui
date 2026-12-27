import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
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
  { id: "1", title: "Slow Morning", artist: "The Kites", minutes: 4 },
  { id: "2", title: "Harbour Lights", artist: "Mina Sol", minutes: 3 },
  { id: "3", title: "Last Jeepney", artist: "The Kites", minutes: 5 },
  { id: "4", title: "Paper Moon", artist: "Rico Dela Rosa", minutes: 2 },
];

export default function OnlyChanges() {
  const apiRef = useDataTableApiRef<Song>();
  const [text, setText] = useState("Sort a column, then click the button.");

  function showChanges() {
    const state = apiRef.current?.exportState({ onlyChanges: true });
    setText(JSON.stringify(state, null, 2));
  }

  return (
    <>
      <DataTable
        label="Songs"
        apiRef={apiRef}
        rows={SONGS}
        columns={COLUMNS}
        showToolbar
        hideFooter
      />
      <Button variant="outlined" onClick={showChanges}>
        Show the changes
      </Button>
      <pre className="max-h-72 w-full overflow-auto rounded-2xl bg-panel p-3 text-xs">
        {text}
      </pre>
    </>
  );
}
