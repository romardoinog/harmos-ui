import { useMemo, useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  ROOT_ROW_ID,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Movie {
  id: string;
  title: string;
  year: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Movie>> = [
  { field: "title", headerName: "Movie" },
  { field: "year", headerName: "Year", type: "number" },
];

const MOVIES: ReadonlyArray<Movie> = Array.from({ length: 20 }, (_, index) => ({
  id: String(index + 1),
  title: `Movie ${index + 1}`,
  year: 1990 + ((index * 7) % 35),
}));

const PAGE_SIZES = [5];

const SMALL_PAGES: DataTableInitialState = {
  pagination: { paginationModel: { pageSize: 5 } },
};

export default function Cache() {
  const apiRef = useDataTableApiRef<Movie>();
  const [requestCount, setRequestCount] = useState(0);
  const dataSource = useMemo(
    (): DataSource<Movie> => ({
      async getRows({ start, end }) {
        setRequestCount((count) => count + 1);
        await new Promise((resolve) => setTimeout(resolve, 600));
        return { rows: MOVIES.slice(start, end + 1), rowCount: MOVIES.length };
      },
    }),
    [],
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outlined"
          onClick={() =>
            void apiRef.current?.dataSource.fetchRows(ROOT_ROW_ID, {
              skipCache: true,
            })
          }
        >
          Load this page again
        </Button>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.dataSource.clearCache()}
        >
          Clear the cache
        </Button>
        <span className="text-sm text-muted">Requests: {requestCount}</span>
      </div>
      <DataTable
        apiRef={apiRef}
        label="Movies"
        dataSource={dataSource}
        columns={COLUMNS}
        initialState={SMALL_PAGES}
        pageSizeOptions={PAGE_SIZES}
        disableColumnSorting
        disableColumnFilter
      />
    </>
  );
}
