import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Cost {
  id: string;
  item: string;
  amount: number | string | null;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Cost>> = [
  { field: "item", headerName: "Item" },
  {
    field: "amount",
    headerName: "Amount",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const COSTS: ReadonlyArray<Cost> = [
  { id: "1", item: "Tent", amount: 3200 },
  { id: "2", item: "Food", amount: 1450 },
  { id: "3", item: "Bus tickets", amount: 980 },
  { id: "4", item: "Total", amount: null },
];

export default function PickCells() {
  return (
    <DataTable
      label="Costs of the trip"
      rows={COSTS}
      columns={COLUMNS}
      formulaA1Notation
      formulaReferencePicking
      showFormulaBar
      layout="table"
      hideFooter
    />
  );
}
