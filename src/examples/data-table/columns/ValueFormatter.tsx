import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  /** A part of 1, for example 0.1 for 10%. */
  discount: number;
  paidWith: string | null;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});
const PERCENT = new Intl.NumberFormat("en-PH", { style: "percent" });

const COLUMNS: ReadonlyArray<DataTableColumn<Invoice>> = [
  { field: "customer", headerName: "Customer" },
  {
    field: "amount",
    headerName: "Amount",
    type: "number",
    valueFormatter: (value) => PESOS.format(Number(value)),
  },
  {
    field: "discount",
    headerName: "Discount",
    type: "number",
    width: 120,
    valueFormatter: (value) => PERCENT.format(Number(value)),
  },
  {
    field: "paidWith",
    headerName: "Paid with",
    valueFormatter: (value) => (value == null ? "Not paid" : String(value)),
  },
];

const INVOICES: ReadonlyArray<Invoice> = [
  {
    id: "1",
    customer: "Ana Cruz",
    amount: 12500,
    discount: 0.1,
    paidWith: "Card",
  },
  {
    id: "2",
    customer: "Ben Reyes",
    amount: 830.5,
    discount: 0,
    paidWith: null,
  },
  {
    id: "3",
    customer: "Carla Santos",
    amount: 4200,
    discount: 0.05,
    paidWith: "Cash",
  },
];

export default function ValueFormatter() {
  return (
    <DataTable label="Invoices" rows={INVOICES} columns={COLUMNS} hideFooter />
  );
}
