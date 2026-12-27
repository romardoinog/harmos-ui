import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Price {
  id: string;
  item: string;
  pesos: number;
  dollars: number | string | null;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Price>> = [
  { field: "item", headerName: "Item", minWidth: 104 },
  {
    field: "pesos",
    headerName: "Pesos",
    type: "number",
    minWidth: 80,
    editable: true,
  },
  {
    field: "dollars",
    headerName: "Dollars",
    type: "number",
    minWidth: 88,
    editable: true,
    allowFormulas: true,
  },
];

const PRICES: ReadonlyArray<Price> = [
  { id: "rate", item: "1 dollar", pesos: 56, dollars: 1 },
  { id: "1", item: "Basket", pesos: 420, dollars: "=B2 / $B$1" },
  { id: "2", item: "Hammock", pesos: 1680, dollars: null },
  { id: "3", item: "Hat", pesos: 350, dollars: null },
  { id: "4", item: "Shell lamp", pesos: 2240, dollars: null },
];

export default function FixedCell() {
  return (
    <DataTable
      label="Prices"
      rows={PRICES}
      columns={COLUMNS}
      formulaA1Notation
      showFormulaBar
      cellSelection
      cellSelectionFillHandle
      // `$B$1` names a position, and a sort would move the rate away from it.
      disableColumnSorting
      disableColumnMenu
      layout="table"
      hideFooter
    />
  );
}
