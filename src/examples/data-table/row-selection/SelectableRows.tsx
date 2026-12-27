import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Bill {
  id: string;
  company: string;
  amount: number;
  isPaid: boolean;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const COLUMNS: ReadonlyArray<DataTableColumn<Bill>> = [
  { field: "company", headerName: "Company" },
  {
    field: "amount",
    headerName: "Amount",
    type: "number",
    valueFormatter: (value) => PESOS.format(Number(value)),
  },
  { field: "isPaid", headerName: "Paid", type: "boolean" },
];

const BILLS: ReadonlyArray<Bill> = [
  { id: "1", company: "City Water", amount: 1240, isPaid: false },
  { id: "2", company: "North Power", amount: 5310.5, isPaid: true },
  { id: "3", company: "Fast Internet", amount: 1699, isPaid: false },
  { id: "4", company: "Tan Cleaning", amount: 3200, isPaid: true },
];

export default function SelectableRows() {
  return (
    <DataTable
      label="Bills"
      rows={BILLS}
      columns={COLUMNS}
      checkboxSelection
      isRowSelectable={({ row }) => !row.isPaid}
    />
  );
}
