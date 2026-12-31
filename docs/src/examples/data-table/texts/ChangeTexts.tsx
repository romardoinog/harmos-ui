import {
  DataTable,
  type DataTableColumn,
  type DataTableLabels,
} from "@romardoinog/harmos-ui-data-table";

interface Book {
  id: string;
  title: string;
  author: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Book>> = [
  { field: "title", headerName: "Title" },
  { field: "author", headerName: "Author" },
];

const BOOKS: ReadonlyArray<Book> = [
  { id: "1", title: "The Quiet Harbor", author: "Ana Cruz" },
  { id: "2", title: "Seven Kites", author: "Ben Reyes" },
  { id: "3", title: "Letters from Iloilo", author: "Carla Lim" },
  { id: "4", title: "A Cup of Rain", author: "Dan Garcia" },
];

const TEXTS: Partial<DataTableLabels> = {
  search: "Find a book",
  noResults: "The library has no such book.",
  rowsPerPage: "Books per page",
  selectedRows: (count) => (count === 1 ? "1 book" : `${count} books`),
};

export default function ChangeTexts() {
  return (
    <DataTable
      label="Books"
      rows={BOOKS}
      columns={COLUMNS}
      localeText={TEXTS}
      checkboxSelection
      showToolbar
    />
  );
}
