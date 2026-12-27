import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Step {
  id: string;
  time: string;
  action: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Step>> = [
  { field: "time", headerName: "Time", width: 120 },
  { field: "action", headerName: "Action" },
];

const ACTIONS = ["Order received", "Order packed", "Order sent"] as const;

const STEPS: ReadonlyArray<Step> = Array.from({ length: 60 }, (_, index) => ({
  id: String(index + 1),
  time: `${String(8 + Math.floor(index / 6)).padStart(2, "0")}:${index % 6}0`,
  action: ACTIONS[index % ACTIONS.length] ?? "Order received",
}));

export default function NoPages() {
  return (
    <DataTable
      label="Steps of today"
      rows={STEPS}
      columns={COLUMNS}
      height={320}
      pagination={false}
    />
  );
}
