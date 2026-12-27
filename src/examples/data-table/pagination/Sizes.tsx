import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Lesson {
  id: string;
  title: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Lesson>> = [
  { field: "title", headerName: "Lesson" },
  { field: "minutes", headerName: "Minutes", type: "number" },
];

const LESSONS: ReadonlyArray<Lesson> = Array.from(
  { length: 23 },
  (_, index) => ({
    id: String(index + 1),
    title: `Lesson ${index + 1}`,
    minutes: 10 + ((index * 7) % 20),
  }),
);

const PAGE_SIZES = [5, 10, { value: -1, label: "All lessons" }];

const SMALL_PAGES: DataTableInitialState = {
  pagination: { paginationModel: { pageSize: 5 } },
};

export default function Sizes() {
  return (
    <DataTable
      label="Lessons"
      rows={LESSONS}
      columns={COLUMNS}
      initialState={SMALL_PAGES}
      pageSizeOptions={PAGE_SIZES}
    />
  );
}
