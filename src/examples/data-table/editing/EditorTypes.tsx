import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: string;
  title: string;
  status: "open" | "active" | "done";
  tags: ReadonlyArray<string>;
  due: Date;
  isUrgent: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "title", headerName: "Task", type: "longText", editable: true },
  {
    field: "status",
    headerName: "Status",
    type: "singleSelect",
    editable: true,
    width: 130,
    valueOptions: [
      { value: "open", label: "Open" },
      { value: "active", label: "In progress" },
      { value: "done", label: "Done" },
    ],
  },
  {
    field: "tags",
    headerName: "Tags",
    type: "multiSelect",
    editable: true,
    width: 190,
    valueOptions: ["Garden", "House", "Money", "Travel"],
  },
  {
    field: "due",
    headerName: "Due",
    type: "date",
    editable: true,
    width: 150,
  },
  {
    field: "isUrgent",
    headerName: "Urgent",
    type: "boolean",
    editable: true,
    width: 100,
  },
];

const TASKS: ReadonlyArray<Task> = [
  {
    id: "1",
    title: "Repair the garden gate",
    status: "open",
    tags: ["Garden", "House"],
    due: new Date(2027, 2, 12),
    isUrgent: false,
  },
  {
    id: "2",
    title: "Pay the water bill",
    status: "active",
    tags: ["Money"],
    due: new Date(2027, 1, 28),
    isUrgent: true,
  },
  {
    id: "3",
    title: "Book the train to Baguio",
    status: "done",
    tags: ["Travel"],
    due: new Date(2027, 1, 3),
    isUrgent: false,
  },
];

export default function EditorTypes() {
  return <DataTable label="Tasks" rows={TASKS} columns={COLUMNS} hideFooter />;
}
