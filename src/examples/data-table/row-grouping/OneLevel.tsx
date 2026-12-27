import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  category: string;
  name: string;
  stock: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "category", headerName: "Category" },
  { field: "name", headerName: "Product" },
  { field: "stock", headerName: "In stock", type: "number" },
];

const PRODUCTS: ReadonlyArray<Product> = [
  { id: "1", category: "Lamps", name: "Desk lamp", stock: 42 },
  { id: "2", category: "Chairs", name: "Office chair", stock: 8 },
  { id: "3", category: "Lamps", name: "Floor lamp", stock: 17 },
  { id: "4", category: "Tables", name: "Dining table", stock: 5 },
  { id: "5", category: "Chairs", name: "Folding chair", stock: 64 },
  { id: "6", category: "Lamps", name: "Wall lamp", stock: 23 },
];

export default function OneLevel() {
  return (
    <DataTable
      label="Products by category"
      rows={PRODUCTS}
      columns={COLUMNS}
      initialState={{
        rowGrouping: { model: ["category"] },
        columns: { columnVisibilityModel: { category: false } },
      }}
      hideFooter
    />
  );
}
