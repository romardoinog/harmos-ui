import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Expense {
  id: string;
  name: string;
  amount: number;
  share: string;
}

const PERCENT = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 1,
});

const COLUMNS: ReadonlyArray<DataTableColumn<Expense>> = [
  { field: "name", headerName: "Expense" },
  { field: "amount", headerName: "Amount", type: "number", editable: true },
  {
    field: "share",
    headerName: "Share",
    type: "number",
    allowFormulas: true,
    valueFormatter: (value) => PERCENT.format(Number(value)),
  },
];

const AMOUNTS = [
  { id: "1", name: "Rent", amount: 18000 },
  { id: "2", name: "Food", amount: 9500 },
  { id: "3", name: "Fun", amount: 3000 },
  { id: "4", name: "Phone", amount: 1200 },
  { id: "5", name: "Fees", amount: 800 },
] as const;

const EXPENSES: ReadonlyArray<Expense> = AMOUNTS.map((expense) => ({
  ...expense,
  share: '=amount / SUM(COLUMN_VALUES("amount"))',
}));

export default function WholeColumn() {
  return (
    <DataTable
      label="Expenses"
      rows={EXPENSES}
      columns={COLUMNS}
      headerFilters
      hideFooter
    />
  );
}
