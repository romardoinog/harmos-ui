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
  { field: "spent", headerName: "Spent", type: "number" },
];

const BUDGETS: ReadonlyArray<Budget> = [
  { id: "1", team: "Design", planned: 120000, spent: 98000 },
  { id: "2", team: "Support", planned: 80000, spent: 81500 },
  { id: "3", team: "Sales", planned: 150000, spent: 132000 },
];

function getTotal(budgets: ReadonlyArray<Budget>): Budget {
  const total = { id: "total", team: "Total", planned: 0, spent: 0 };
  for (const { planned, spent } of budgets) {
    total.planned += planned;
    total.spent += spent;
  }
  return total;
}

const PINNED_ROWS = { bottom: [getTotal(BUDGETS)] };

export default function TotalRow() {
  return (
    <DataTable
      label="Budgets"
      rows={BUDGETS}
      columns={COLUMNS}
      pinnedRows={PINNED_ROWS}
      getRowClassName={({ id }) => (id === "total" ? "font-medium" : "")}
      hideFooter
    />
  );
}
