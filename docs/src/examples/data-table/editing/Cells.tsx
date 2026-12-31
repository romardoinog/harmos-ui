import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "code", headerName: "Code", width: 110 },
  { field: "name", headerName: "Product", editable: true },
  { field: "stock", headerName: "In stock", type: "number", editable: true },
];

const PRODUCTS: ReadonlyArray<Product> = [
  { id: "1", code: "NB-01", name: "Notebook", stock: 42 },
  { id: "2", code: "PN-07", name: "Blue pen", stock: 180 },
  { id: "3", code: "ST-03", name: "Stapler", stock: 9 },
  { id: "4", code: "TP-12", name: "Clear tape", stock: 36 },
];

export default function Cells() {
  return (
    <DataTable label="Products" rows={PRODUCTS} columns={COLUMNS} hideFooter />
  );
}
