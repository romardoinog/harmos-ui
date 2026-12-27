import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface ReceiptLine {
  id: string;
  product: string;
  quantity: number | null;
  price: number | null;
  amount: number;
}

const TOTAL_ID = "total";

const COLUMNS: ReadonlyArray<DataTableColumn<ReceiptLine>> = [
  {
    field: "product",
    headerName: "Product",
    colSpan: (_, row) => (row.id === TOTAL_ID ? 3 : 1),
    cellClassName: ({ row }) => (row.id === TOTAL_ID ? "font-semibold" : ""),
  },
  { field: "quantity", headerName: "Quantity", type: "number", width: 120 },
  { field: "price", headerName: "Price", type: "number", width: 120 },
  {
    field: "amount",
    headerName: "Amount",
    type: "number",
    width: 120,
    cellClassName: ({ row }) => (row.id === TOTAL_ID ? "font-semibold" : ""),
  },
];

const LINES: ReadonlyArray<ReceiptLine> = [
  { id: "1", product: "Rice, 5 kg", quantity: 2, price: 290, amount: 580 },
  { id: "2", product: "Eggs, 12", quantity: 1, price: 115, amount: 115 },
  { id: "3", product: "Mangoes, 1 kg", quantity: 3, price: 140, amount: 420 },
  {
    id: TOTAL_ID,
    product: "Total",
    quantity: null,
    price: null,
    amount: 1115,
  },
];

export default function ColSpan() {
  return (
    <DataTable
      label="Receipt"
      rows={LINES}
      columns={COLUMNS}
      // A sort would move the total away from the end.
      disableColumnSorting
      hideFooter
    />
  );
}
