import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  sku: string;
  name: string;
  inStock: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "sku", headerName: "SKU" },
  { field: "name", headerName: "Product" },
  { field: "inStock", headerName: "In stock", type: "number" },
];

const PRODUCTS: ReadonlyArray<Product> = [
  { sku: "LAMP-01", name: "Desk lamp", inStock: 42 },
  { sku: "CHAIR-07", name: "Office chair", inStock: 8 },
  { sku: "SHELF-03", name: "Wall shelf", inStock: 0 },
  { sku: "RUG-12", name: "Wool rug", inStock: 15 },
];

export default function Ids() {
  return (
    <DataTable
      label="Products"
      rows={PRODUCTS}
      columns={COLUMNS}
      getRowId={(product) => product.sku}
      hideFooter
    />
  );
}
