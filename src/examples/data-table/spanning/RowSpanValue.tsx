import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface OrderLine {
  id: string;
  order: string;
  product: string;
  quantity: number;
  price: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<OrderLine>> = [
  { field: "order", headerName: "Order", width: 120 },
  { field: "product", headerName: "Product" },
  {
    field: "quantity",
    headerName: "Quantity",
    type: "number",
    width: 120,
    rowSpanValueGetter: () => null,
  },
  {
    field: "price",
    headerName: "Price",
    type: "number",
    width: 120,
    rowSpanValueGetter: (value, row) => `${row.order}: ${value}`,
  },
];

const LINES: ReadonlyArray<OrderLine> = [
  { id: "1", order: "A-1041", product: "Blue cup", quantity: 2, price: 180 },
  { id: "2", order: "A-1041", product: "Green cup", quantity: 2, price: 180 },
  { id: "3", order: "A-1042", product: "White cup", quantity: 2, price: 180 },
  { id: "4", order: "A-1042", product: "Tea pot", quantity: 1, price: 750 },
  { id: "5", order: "A-1043", product: "Large plate", quantity: 6, price: 220 },
];

export default function RowSpanValue() {
  return (
    <DataTable
      label="Order lines"
      rows={LINES}
      columns={COLUMNS}
      rowSpanning
      hideFooter
    />
  );
}
