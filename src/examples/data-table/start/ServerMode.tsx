import { useEffect, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type FilterModel,
  type PaginationModel,
  type SortModel,
} from "@romardoinog/harmos-ui-data-table";

interface City {
  id: string;
  name: string;
  people: number;
}

interface Query {
  page: PaginationModel;
  sort: SortModel;
  filter: FilterModel;
}

interface Answer {
  query: Query;
  rows: ReadonlyArray<City>;
  rowCount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<City>> = [
  { field: "name", headerName: "City" },
  {
    field: "people",
    headerName: "People",
    type: "number",
    valueFormatter: (value) => Number(value).toLocaleString("en-PH"),
  },
];

const CITIES: ReadonlyArray<City> = [
  { id: "1", name: "Quezon City", people: 2_960_048 },
  { id: "2", name: "Manila", people: 1_846_513 },
  { id: "3", name: "Davao City", people: 1_776_949 },
  { id: "4", name: "Caloocan", people: 1_661_584 },
  { id: "5", name: "Zamboanga City", people: 977_234 },
  { id: "6", name: "Cebu City", people: 964_169 },
];

const NO_CITIES: ReadonlyArray<City> = [];

const FIRST_QUERY: Query = {
  page: { page: 0, pageSize: 3 },
  sort: [],
  filter: { items: [] },
};

const COMPARATORS: Readonly<Record<string, (a: City, b: City) => number>> = {
  name: (a, b) => a.name.localeCompare(b.name),
  people: (a, b) => a.people - b.people,
};

/** The first rule counts most. The next one decides between cities that it finds equal. */
function compareCities(a: City, b: City, sortModel: SortModel) {
  for (const { field, sort } of sortModel) {
    const result = COMPARATORS[field]?.(a, b) ?? 0;
    if (result !== 0) return sort === "asc" ? result : -result;
  }
  return 0;
}

/** Stands for your server. It searches, sorts and returns the rows of one page. */
async function fetchCities(query: Query): Promise<Answer> {
  const { page, sort, filter } = query;
  await new Promise((resolve) => setTimeout(resolve, 400));
  const words = (filter.quickFilterValues ?? []).map(String);
  const found = CITIES.filter(({ name }) =>
    words.every((word) => name.toLowerCase().includes(word.toLowerCase())),
  );
  found.sort((a, b) => compareCities(a, b, sort));
  const start = page.page * page.pageSize;
  const rows = found.slice(start, start + page.pageSize);
  return { query, rows, rowCount: found.length };
}

export default function ServerMode() {
  const [query, setQuery] = useState(FIRST_QUERY);
  const [answer, setAnswer] = useState<Answer | null>(null);
  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      const next = await fetchCities(query);
      // A newer request is on its way, so this answer is too old.
      if (isCurrent) setAnswer(next);
    };
    load();
    return () => {
      isCurrent = false;
    };
  }, [query]);
  return (
    <DataTable
      label="Cities"
      rows={answer?.rows ?? NO_CITIES}
      rowCount={answer?.rowCount ?? -1}
      columns={COLUMNS}
      loading={answer?.query !== query}
      showToolbar
      disableColumnFilter
      // The server cannot sort by a column that only the browser computes.
      disableComputedColumns
      paginationMode="server"
      paginationModel={query.page}
      onPaginationModelChange={(page) => setQuery((old) => ({ ...old, page }))}
      pageSizeOptions={[3, 6]}
      sortingMode="server"
      sortModel={query.sort}
      onSortModelChange={(sort) => setQuery((old) => ({ ...old, sort }))}
      filterMode="server"
      filterModel={query.filter}
      onFilterModelChange={(filter) => setQuery((old) => ({ ...old, filter }))}
    />
  );
}
