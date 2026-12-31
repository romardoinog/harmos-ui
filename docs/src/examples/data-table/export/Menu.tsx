import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Expense {
  id: string;
  date: Date;
  shop: string;
  amount: number;
  comment: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Expense>> = [
  { field: "date", headerName: "Date", type: "date" },
  { field: "shop", headerName: "Shop" },
  { field: "amount", headerName: "Amount", type: "number" },
  { field: "comment", headerName: "Private comment", disableExport: true },
];

const EXPENSES: ReadonlyArray<Expense> = [
  {
    id: "1",
    date: new Date(2026, 4, 2),
    shop: "Office Store",
    amount: 1240,
    comment: "Two chairs",
  },
  {
    id: "2",
    date: new Date(2026, 4, 9),
    shop: "Taxi",
    amount: 380,
    comment: "Ask for the receipt",
  },
  {
    id: "3",
    date: new Date(2026, 4, 17),
    shop: "Blue Door Café",
    amount: 960,
    comment: "Lunch with Ana",
  },
  {
    id: "4",
    date: new Date(2026, 4, 23),
    shop: "Print House",
    amount: 2150,
    comment: "Paid by card",
  },
];

export default function Menu() {
  return (
    <DataTable
      label="Expenses"
      rows={EXPENSES}
      columns={COLUMNS}
      showToolbar
      checkboxSelection
      hideFooter
    />
  );
}
