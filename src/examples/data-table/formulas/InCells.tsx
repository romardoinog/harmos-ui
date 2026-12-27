import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface OrderLine {
  id: string;
  product: string;
  price: number;
  quantity: number;
  /** A number, or a formula that starts with `=`. */
  total: number | string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<OrderLine>> = [
  { field: "product", headerName: "Product" },
  { field: "price", headerName: "Price", type: "number", editable: true },
  { field: "quantity", headerName: "Quantity", type: "number", editable: true },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const LINES: ReadonlyArray<OrderLine> = [
  {
    id: "1",
    product: "Desk lamp",
    price: 850,
    quantity: 2,
    total: "=price * quantity",
  },
  {
    id: "2",
    product: "Office chair",
    price: 4200,
    quantity: 1,
    total: "=price * quantity",
  },
  {
    id: "3",
    product: "Notebook",
    price: 65,
    quantity: 20,
    total: "=price * quantity * 0.9",
  },
  { id: "4", product: "Delivery", price: 0, quantity: 1, total: 150 },
];

export default function InCells() {
  return <DataTable label="Order" rows={LINES} columns={COLUMNS} hideFooter />;
}
