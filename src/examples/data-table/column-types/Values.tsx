import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: string;
  name: string;
  hours: number;
  /** Dates arrive from a server as text. */
  dueOn: string;
  changedAt: string;
  isDone: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "name", headerName: "Task" },
  { field: "hours", headerName: "Hours", type: "number", width: 90 },
  {
    field: "dueOn",
    headerName: "Due",
    type: "date",
    width: 120,
    valueGetter: (_, row) => new Date(row.dueOn),
  },
  {
    field: "changedAt",
    headerName: "Last change",
    type: "dateTime",
    width: 210,
    valueGetter: (_, row) => new Date(row.changedAt),
  },
  { field: "isDone", headerName: "Done", type: "boolean", width: 90 },
];

const TASKS: ReadonlyArray<Task> = [
  {
    id: "1",
    name: "Write the invoice",
    hours: 2,
    dueOn: "2026-03-06T00:00",
    changedAt: "2026-03-02T09:15",
    isDone: true,
  },
  {
    id: "2",
    name: "Call the supplier",
    hours: 0.5,
    dueOn: "2026-03-09T00:00",
    changedAt: "2026-03-05T14:40",
    isDone: false,
  },
  {
    id: "3",
    name: "Count the stock",
    hours: 6,
    dueOn: "2026-02-27T00:00",
    changedAt: "2026-02-26T17:05",
    isDone: true,
  },
];

export default function Values() {
  return <DataTable label="Tasks" rows={TASKS} columns={COLUMNS} hideFooter />;
}
