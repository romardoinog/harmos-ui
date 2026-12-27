import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Mistake {
  id: string;
  problem: string;
  amount: number;
  people: number;
  result: number | string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Mistake>> = [
  { field: "problem", headerName: "Problem", width: 250 },
  { field: "amount", headerName: "Amount", type: "number", editable: true },
  { field: "people", headerName: "People", type: "number", editable: true },
  {
    field: "result",
    headerName: "Result",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const FORMULAS = [
  { problem: "It divides by 0", result: "=amount / people" },
  { problem: "The function has a wrong name", result: "=TOTAL(amount)" },
  { problem: "The column does not exist", result: "=amount * tax" },
  { problem: "A text is not a number", result: "=problem * 2" },
  { problem: "It reads its own cell", result: "=result + 1" },
  { problem: "A bracket is missing", result: "=ROUND(amount" },
] as const;

const MISTAKES: ReadonlyArray<Mistake> = FORMULAS.map((formula, index) => ({
  ...formula,
  id: String(index + 1),
  amount: 1200,
  people: 0,
}));

export default function Errors() {
  return (
    <DataTable
      label="Formula errors"
      rows={MISTAKES}
      columns={COLUMNS}
      showFormulaBar
      hideFooter
    />
  );
}
