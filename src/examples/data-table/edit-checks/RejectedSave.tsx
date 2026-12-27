import { useSnackbar } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Budget {
  id: string;
  team: string;
  amount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Budget>> = [
  { field: "team", headerName: "Team" },
  { field: "amount", headerName: "Budget", type: "number", editable: true },
];

const BUDGETS: ReadonlyArray<Budget> = [
  { id: "1", team: "Design", amount: 30000 },
  { id: "2", team: "Sales", amount: 45000 },
  { id: "3", team: "Support", amount: 22000 },
];

/** Stands for your server, which refuses a budget above its limit. */
async function saveBudget(budget: Budget): Promise<Budget> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (budget.amount > 50000) {
    throw new Error(`${budget.team} cannot have more than 50,000.`);
  }
  return budget;
}

export default function RejectedSave() {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <DataTable
      label="Budgets"
      rows={BUDGETS}
      columns={COLUMNS}
      processRowUpdate={saveBudget}
      onProcessRowUpdateError={(error) => {
        const message =
          error instanceof Error ? error.message : "The save did not work.";
        enqueueSnackbar({ message, severity: "error" });
      }}
      hideFooter
    />
  );
}
