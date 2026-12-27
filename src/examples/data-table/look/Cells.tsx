import {
  type CellParams,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Account {
  id: string;
  name: string;
  code: string;
  change: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Account>> = [
  { field: "name", headerName: "Account", cellClassName: "font-semibold" },
  { field: "code", headerName: "Code", cellClassName: "font-mono text-muted" },
  {
    field: "change",
    headerName: "Change",
    type: "number",
    headerClassName: "text-accent",
    cellClassName: ({ value }) =>
      Number(value) < 0 ? "text-stop" : "text-pass",
  },
];

const ACCOUNTS: ReadonlyArray<Account> = [
  { id: "1", name: "Savings", code: "SAV-01", change: 1250 },
  { id: "2", name: "Travel", code: "TRV-04", change: -480 },
  { id: "3", name: "Office", code: "OFF-02", change: -95 },
  { id: "4", name: "Gifts", code: "GIF-09", change: 60 },
];

/** Runs for every cell of every column. */
function getCellClassName({ value }: CellParams<Account>): string {
  return typeof value === "number" ? "tabular-nums" : "";
}

export default function Cells() {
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
