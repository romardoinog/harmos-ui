import {
  type CellParams,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Account {
  id: string;
  name: string;
  owner: string | null;
  balance: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Account>> = [
  { field: "name", headerName: "Account", cellClassName: "font-medium" },
  {
    field: "owner",
    headerName: "Owner",
    valueFormatter: (value) => (value == null ? "Nobody" : String(value)),
  },
  {
    field: "balance",
    headerName: "Balance",
    type: "number",
    cellClassName: ({ value }) =>
      Number(value) < 0 ? "text-stop" : "text-pass",
  },
];

const ACCOUNTS: ReadonlyArray<Account> = [
  { id: "1", name: "Travel", owner: "Ana Cruz", balance: 18200 },
  { id: "2", name: "Repairs", owner: null, balance: -3400 },
  { id: "3", name: "Training", owner: "Ben Reyes", balance: 7650 },
  { id: "4", name: "Events", owner: null, balance: 920 },
];

function getCellClassName({ value }: CellParams<Account>) {
  return value == null ? "text-muted italic" : "";
}

export default function ClassNames() {
  return (
    <DataTable
      label="Accounts"
      rows={ACCOUNTS}
      columns={COLUMNS}
      getCellClassName={getCellClassName}
      hideFooter
    />
  );
}
