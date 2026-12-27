import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Bill {
  id: string;
  supplier: string;
  amount: number;
  account: string;
  state: string;
}

const INITIAL_STATE: DataTableInitialState = {
  columns: { orderedFields: ["state", "supplier"] },
};

const COLUMNS: ReadonlyArray<DataTableColumn<Bill>> = [
  { field: "supplier", headerName: "Supplier" },
  { field: "amount", headerName: "Amount", type: "number" },
  { field: "account", headerName: "Account" },
  { field: "state", headerName: "State" },
];

const BILLS: ReadonlyArray<Bill> = [
  {
    id: "1",
    supplier: "Laguna Paper Works",
    amount: 5400,
    account: "Office",
    state: "Open",
  },
  {
    id: "2",
    supplier: "Red Van",
    amount: 1250,
    account: "Transport",
    state: "Paid",
  },
  {
    id: "3",
    supplier: "Bright Power",
    amount: 9870,
    account: "Energy",
    state: "Late",
  },
];

export default function StartOrder() {
  return (
    <DataTable
      label="Bills"
      rows={BILLS}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      hideFooter
    />
  );
}
