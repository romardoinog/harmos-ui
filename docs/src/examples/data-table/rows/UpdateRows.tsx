import { useRef } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: number;
  name: string;
  owner: string;
  isDone: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "name", headerName: "Task" },
  { field: "owner", headerName: "Owner" },
  { field: "isDone", headerName: "Done", type: "boolean" },
];

const TASKS: ReadonlyArray<Task> = [
  { id: 1, name: "Order the paper", owner: "Ana", isDone: false },
  { id: 2, name: "Print the posters", owner: "Ben", isDone: false },
  { id: 3, name: "Book the room", owner: "Carla", isDone: false },
];

export default function UpdateRows() {
  const apiRef = useDataTableApiRef<Task>();
  const nextId = useRef(TASKS.length + 1);

  function addTask() {
    const id = nextId.current++;
    const task = { id, name: `Task ${id}`, owner: "Dan", isDone: false };
    apiRef.current?.updateRows([task]);
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button variant="outlined" onClick={addTask}>
          Add a task
        </Button>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.updateRows([{ id: 1, isDone: true }])}
        >
          Finish task 1
        </Button>
        <Button
          variant="outlined"
          color="error"
          onClick={() =>
            apiRef.current?.updateRows([{ id: 3, _action: "delete" }])
          }
        >
          Delete task 3
        </Button>
      </div>
      <DataTable
        label="Tasks"
        apiRef={apiRef}
        rows={TASKS}
        columns={COLUMNS}
        hideFooter
      />
    </>
  );
}
