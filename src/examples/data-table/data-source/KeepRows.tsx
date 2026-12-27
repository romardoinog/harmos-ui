import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Book {
  id: string;
  title: string;
  pages: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Book>> = [
  { field: "title", headerName: "Title" },
  { field: "pages", headerName: "Pages", type: "number" },
];

const BOOKS: ReadonlyArray<Book> = Array.from({ length: 30 }, (_, index) => ({
  id: String(index + 1),
  title: `Book ${index + 1}`,
  pages: 120 + ((index * 53) % 400),
}));

/** Stands for your server. */
const BOOK_SOURCE: DataSource<Book> = {
  async getRows({ start, end }) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { rows: BOOKS.slice(start, end + 1), rowCount: BOOKS.length };
  },
};

const PAGE_SIZES = [5, 10];

const SMALL_PAGES: DataTableInitialState = {
  pagination: { paginationModel: { pageSize: 5 } },
};

export default function KeepRows() {
  return (
    <DataTable
      label="Books"
      dataSource={BOOK_SOURCE}
      dataSourceKeepPreviousData
      columns={COLUMNS}
      initialState={SMALL_PAGES}
      pageSizeOptions={PAGE_SIZES}
      disableColumnSorting
      disableColumnFilter
    />
  );
}
