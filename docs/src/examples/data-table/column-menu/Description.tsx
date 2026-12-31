import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  name: string;
  stock: number;
  reach: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "name", headerName: "Product" },
  {
    field: "stock",
    headerName: "Stock",
    type: "number",
    description: "The pieces in every warehouse, without the reserved ones",
  },
  {
    field: "reach",
    headerName: "Reach",
    type: "number",
    description: "How many days the stock lasts at the sales of this month",
  },
];

const PRODUCTS: ReadonlyArray<Product> = [
  { id: "1", name: "Desk lamp", stock: 140, reach: 35 },
  { id: "2", name: "Office chair", stock: 22, reach: 9 },
  { id: "3", name: "Whiteboard", stock: 61, reach: 74 },
];

export default function Description() {
  return (
    <DataTable label="Products" rows={PRODUCTS} columns={COLUMNS} hideFooter />
  );
}
