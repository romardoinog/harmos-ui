import { useEffect, useState } from "react";
import { FormControlLabel, Switch, Typography } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type EventHandler,
  type SortModel,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Movie {
  id: string;
  title: string;
  year: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Movie>> = [
  { field: "title", headerName: "Movie" },
  { field: "year", headerName: "Year" },
];

const MOVIES: ReadonlyArray<Movie> = [
  { id: "1", title: "The Last Ferry", year: 2019 },
  { id: "2", title: "Paper Lanterns", year: 2024 },
  { id: "3", title: "Two Umbrellas", year: 2011 },
  { id: "4", title: "Night Market", year: 2022 },
];

export default function Events() {
  const apiRef = useDataTableApiRef<Movie>();
  const [isListening, setIsListening] = useState(true);
  const [message, setMessage] = useState("Sort a column.");

  useEffect(() => {
    const api = apiRef.current;
    if (api == null || !isListening) return undefined;
    const showSort: EventHandler<SortModel> = ([first = null]) => {
      setMessage(
        first == null
          ? "The rows are not sorted."
          : `Sorted by ${first.field}, ${first.sort}.`,
      );
    };
    // The returned function ends the subscription, so the effect returns it.
    return api.subscribeEvent("sortModelChange", showSort);
  }, [apiRef, isListening]);

  return (
    <>
      <FormControlLabel
        label="Listen to the sort"
        control={
          <Switch
            checked={isListening}
            onChange={(_event, checked) => setIsListening(checked)}
          />
        }
      />
      <DataTable
        label="Movies"
        apiRef={apiRef}
        rows={MOVIES}
        columns={COLUMNS}
        hideFooter
      />
      <Typography variant="body2" color="muted" role="status">
        {message}
      </Typography>
    </>
  );
}
