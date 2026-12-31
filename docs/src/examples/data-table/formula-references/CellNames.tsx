import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Month {
  id: string;
  name: string;
  saved: number;
  balance: number | string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Month>> = [
  { field: "name", headerName: "Month", minWidth: 92 },
  {
    field: "saved",
    headerName: "Saved",
    type: "number",
    minWidth: 84,
    editable: true,
  },
  {
    field: "balance",
    headerName: "Balance",
    type: "number",
    minWidth: 96,
    editable: true,
    allowFormulas: true,
  },
];

const MONTHS: ReadonlyArray<Month> = [
  { id: "1", name: "January", saved: 2000, balance: "=B1" },
  { id: "2", name: "February", saved: 1500, balance: "=C1 + B2" },
  { id: "3", name: "March", saved: 2500, balance: "=C2 + B3" },
  { id: "4", name: "April", saved: 1800, balance: "=C3 + B4" },
];

export default function CellNames() {
  return (
    <DataTable
      label="Savings"
      rows={MONTHS}
      columns={COLUMNS}
      formulaA1Notation
      showFormulaBar
      // The formulas in the rows count positions, and a sort would change them.
      disableColumnSorting
      disableColumnMenu
      layout="table"
      hideFooter
    />
  );
}
