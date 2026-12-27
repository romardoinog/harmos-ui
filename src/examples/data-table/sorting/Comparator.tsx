import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  type SortComparator,
} from "@romardoinog/harmos-ui-data-table";

interface Shirt {
  id: string;
  colour: string;
  size: string;
  inStock: number;
}

const SIZES: ReadonlyArray<string> = ["S", "M", "L", "XL"];

const compareSizes: SortComparator = (a, b) =>
  SIZES.indexOf(String(a)) - SIZES.indexOf(String(b));

const COLUMNS: ReadonlyArray<DataTableColumn<Shirt>> = [
  { field: "colour", headerName: "Colour" },
  { field: "size", headerName: "Size", sortComparator: compareSizes },
  { field: "inStock", headerName: "In stock", type: "number" },
];

const SHIRTS: ReadonlyArray<Shirt> = [
  { id: "1", colour: "Blue", size: "XL", inStock: 4 },
  { id: "2", colour: "Blue", size: "S", inStock: 12 },
  { id: "3", colour: "White", size: "L", inStock: 7 },
  { id: "4", colour: "White", size: "M", inStock: 0 },
  { id: "5", colour: "Green", size: "S", inStock: 9 },
];

const SMALLEST_FIRST: DataTableInitialState = {
  sorting: { sortModel: [{ field: "size", sort: "asc" }] },
};

export default function Comparator() {
  return (
    <DataTable
      label="Shirts"
      rows={SHIRTS}
      columns={COLUMNS}
      initialState={SMALLEST_FIRST}
      hideFooter
    />
  );
}
