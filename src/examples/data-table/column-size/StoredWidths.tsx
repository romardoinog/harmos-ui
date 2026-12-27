import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Supplier {
  id: string;
  name: string;
  product: string;
  phone: string;
}

/** Stands for what your app stored at the last visit. */
const STORED: DataTableInitialState = {
  columns: { widths: { name: 260, phone: 180 } },
};

const COLUMNS: ReadonlyArray<DataTableColumn<Supplier>> = [
  { field: "name", headerName: "Supplier", width: 120 },
  { field: "product", headerName: "Product" },
  { field: "phone", headerName: "Phone", width: 120 },
];

const SUPPLIERS: ReadonlyArray<Supplier> = [
  {
    id: "1",
    name: "Bukidnon Farm Partners",
    product: "Coffee",
    phone: "0900 000 0001",
  },
  {
    id: "2",
    name: "Laguna Paper Works",
    product: "Boxes",
    phone: "0900 000 0002",
  },
  {
    id: "3",
    name: "Negros Sugar House",
    product: "Sugar",
    phone: "0900 000 0003",
  },
];

export default function StoredWidths() {
  return (
    <DataTable
      label="Suppliers"
      rows={SUPPLIERS}
      columns={COLUMNS}
      initialState={STORED}
      layout="table"
      hideFooter
    />
  );
}
