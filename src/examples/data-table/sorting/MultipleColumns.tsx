import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: string;
  project: string;
  name: string;
  hours: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "project", headerName: "Project" },
  { field: "name", headerName: "Task" },
  { field: "hours", headerName: "Hours", type: "number", width: 130 },
];

const TASKS: ReadonlyArray<Task> = [
  { id: "1", project: "Website", name: "Write the texts", hours: 6 },
  { id: "2", project: "Mobile app", name: "Test the login", hours: 3 },
  { id: "3", project: "Website", name: "Take the photos", hours: 9 },
  { id: "4", project: "Mobile app", name: "Draw the icons", hours: 8 },
  { id: "5", project: "Office move", name: "Order the desks", hours: 2 },
  { id: "6", project: "Website", name: "Check the links", hours: 1 },
];

const BY_PROJECT_AND_HOURS: DataTableInitialState = {
  sorting: {
    sortModel: [
      { field: "project", sort: "asc" },
      { field: "hours", sort: "desc" },
    ],
  },
};

export default function MultipleColumns() {
  return (
    <DataTable
      label="Tasks by project"
      rows={TASKS}
      columns={COLUMNS}
      initialState={BY_PROJECT_AND_HOURS}
      multipleColumnsSortingMode="always"
      hideFooter
    />
  );
}
