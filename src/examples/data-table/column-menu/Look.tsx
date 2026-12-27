import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Budget {
  id: string;
  team: string;
  planned: number;
  spent: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Budget>> = [
  { field: "team", headerName: "Team" },
  { field: "planned", headerName: "Planned", type: "number" },
  {
    field: "spent",
    headerName: "Spent",
    type: "number",
    headerClassName: "bg-panel font-semibold text-accent",
  },
];

const BUDGETS: ReadonlyArray<Budget> = [
  { id: "1", team: "Design", planned: 120000, spent: 98000 },
  { id: "2", team: "Marketing", planned: 300000, spent: 312500 },
  { id: "3", team: "Support", planned: 80000, spent: 41200 },
];

export default function Look() {
  return (
    <DataTable
      label="Budgets"
      rows={BUDGETS}
      columns={COLUMNS}
      columnHeaderHeight={60}
      hideFooter
    />
  );
}
