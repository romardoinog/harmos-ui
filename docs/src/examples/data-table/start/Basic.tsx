import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Book {
  id: string;
  title: string;
  author: string;
  year: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Book>> = [
  { field: "title", headerName: "Title" },
  { field: "author", headerName: "Author" },
  { field: "year", headerName: "Year", type: "number", width: 110 },
];

const BOOKS: ReadonlyArray<Book> = [
  { id: "1", title: "Noli Me Tángere", author: "José Rizal", year: 1887 },
  { id: "2", title: "Emma", author: "Jane Austen", year: 1815 },
  { id: "3", title: "Dracula", author: "Bram Stoker", year: 1897 },
];

export default function Basic() {
  return <DataTable label="Books" rows={BOOKS} columns={COLUMNS} hideFooter />;
}
