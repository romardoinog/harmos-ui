import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Server {
  id: string;
  name: string;
  state: "Running" | "Slow" | "Stopped";
  load: number;
}

const STATE_COLORS = {
  Running: "text-pass",
  Slow: "text-review",
  Stopped: "text-stop",
} as const satisfies Readonly<Record<Server["state"], string>>;

const COLUMNS: ReadonlyArray<DataTableColumn<Server>> = [
  { field: "name", headerName: "Server" },
  {
    field: "state",
    headerName: "State",
    cellClassName: ({ row }) => `font-medium ${STATE_COLORS[row.state]}`,
  },
  { field: "load", headerName: "Load in percent", type: "number" },
];

const SERVERS: ReadonlyArray<Server> = [
  { id: "1", name: "Web 1", state: "Running", load: 34 },
  { id: "2", name: "Web 2", state: "Running", load: 41 },
  { id: "3", name: "Search", state: "Slow", load: 93 },
  { id: "4", name: "Backup", state: "Stopped", load: 0 },
];

export default function LightAndDark() {
  return (
    <DataTable label="Servers" rows={SERVERS} columns={COLUMNS} hideFooter />
  );
}
