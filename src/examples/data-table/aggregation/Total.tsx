import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Expense {
  id: string;
  item: string;
  quantity: number;
  cost: number;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const COLUMNS: ReadonlyArray<DataTableColumn<Expense>> = [
  { field: "item", headerName: "Item" },
  { field: "quantity", headerName: "Quantity", type: "number" },
  {
    field: "cost",
    headerName: "Cost",
    type: "number",
    valueFormatter: (value) => PESOS.format(Number(value)),
  },
];

const EXPENSES: ReadonlyArray<Expense> = [
  { id: "1", item: "Paper", quantity: 40, cost: 3200 },
  { id: "2", item: "Printer ink", quantity: 6, cost: 5400 },
  { id: "3", item: "Coffee", quantity: 12, cost: 2880 },
  { id: "4", item: "Name tags", quantity: 150, cost: 1125 },
  { id: "5", item: "Room for one day", quantity: 1, cost: 9500 },
];

export default function Total() {
  return (
    <DataTable
      label="Expenses"
      rows={EXPENSES}
      columns={COLUMNS}
      initialState={{
        aggregation: { model: { quantity: "sum", cost: "sum" } },
      }}
      hideFooter
    />
  );
}
