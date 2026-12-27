import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface OrderLine {
  id: string;
  product: string;
  quantity: number;
  price: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<OrderLine>> = [
  { field: "product", headerName: "Product" },
  { field: "quantity", headerName: "Quantity", type: "number", width: 120 },
  { field: "price", headerName: "Price", type: "number", width: 120 },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    width: 120,
    valueGetter: (_, row) => row.quantity * row.price,
  },
];

const LINES: ReadonlyArray<OrderLine> = [
  { id: "1", product: "Desk lamp", quantity: 4, price: 850 },
  { id: "2", product: "Office chair", quantity: 1, price: 6200 },
  { id: "3", product: "Notebook", quantity: 30, price: 95 },
  { id: "4", product: "Whiteboard", quantity: 2, price: 2400 },
];

export default function ValueGetter() {
  return (
    <DataTable label="Order lines" rows={LINES} columns={COLUMNS} hideFooter />
  );
}
