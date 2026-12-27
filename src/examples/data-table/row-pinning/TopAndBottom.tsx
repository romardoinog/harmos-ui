import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Runner {
  id: string;
  name: string;
  kilometres: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Runner>> = [
  { field: "name", headerName: "Runner" },
  { field: "kilometres", headerName: "Kilometres", type: "number" },
];

const RUNNERS: ReadonlyArray<Runner> = [
  { id: "1", name: "Ana", kilometres: 42 },
  { id: "2", name: "Ben", kilometres: 31 },
  { id: "3", name: "Carla", kilometres: 56 },
  { id: "4", name: "Dan", kilometres: 18 },
  { id: "5", name: "Ella", kilometres: 47 },
  { id: "6", name: "Felix", kilometres: 25 },
  { id: "7", name: "Grace", kilometres: 38 },
  { id: "8", name: "Hugo", kilometres: 12 },
  { id: "9", name: "Iris", kilometres: 61 },
  { id: "10", name: "Jon", kilometres: 30 },
];

const PINNED_ROWS = {
  top: [{ id: "goal", name: "Goal of the month", kilometres: 40 }],
  bottom: [{ id: "average", name: "Average", kilometres: 36 }],
};

export default function TopAndBottom() {
  return (
    <DataTable
      label="Runners"
      rows={RUNNERS}
      columns={COLUMNS}
      pinnedRows={PINNED_ROWS}
      height={340}
      hideFooter
    />
  );
}
