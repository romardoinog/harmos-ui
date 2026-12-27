import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Salary {
  id: string;
  job: string;
  pay: number | string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Salary>> = [
  { field: "job", headerName: "Job" },
  {
    field: "pay",
    headerName: "Pay",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const SALARIES: ReadonlyArray<Salary> = [
  { id: "junior", job: "Junior cook", pay: 18000 },
  {
    id: "cook",
    job: "Cook",
    pay: '=REF(COLUMN("pay"), ROW("junior")) * 1.25',
  },
  {
    id: "chef",
    job: "Head chef",
    pay: '=REF(COLUMN("pay"), ROW("cook")) * 1.6',
  },
];

/** A pinned row is no part of `COLUMN_VALUES`, so the total does not count itself. */
const PINNED_ROWS = {
  bottom: [
    { id: "total", job: "Total", pay: '=SUM(COLUMN_VALUES("pay"))' },
  ] satisfies ReadonlyArray<Salary>,
};

export default function RowNames() {
  return (
    <DataTable
      label="Salaries"
      rows={SALARIES}
      columns={COLUMNS}
      pinnedRows={PINNED_ROWS}
      hideFooter
    />
  );
}
