import { useState } from "react";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: string;
  name: string;
  stage: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "name", headerName: "Task", sortable: false },
  { field: "stage", headerName: "Stage", sortable: false },
];

const TASKS: ReadonlyArray<Task> = [
  { id: "1", name: "Draw the poster", stage: "To do" },
  { id: "2", name: "Ask for a price", stage: "To do" },
  { id: "3", name: "Write the text", stage: "In work" },
  { id: "4", name: "Choose the photos", stage: "In work" },
  { id: "5", name: "Pick a date", stage: "Done" },
];

/** Stands for the request to your server. It returns the saved row. */
async function saveTask(task: Task): Promise<Task> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return task;
}

export default function BetweenGroups() {
  const [message, setMessage] = useState("Drag a task to another stage.");

  async function handleUpdate(newTask: Task) {
    const task = await saveTask(newTask);
    setMessage(`${task.name}: ${task.stage}`);
    return task;
  }

  return (
    <>
      <DataTable
        label="Tasks"
        rows={TASKS}
        columns={COLUMNS}
        initialState={{
          rowGrouping: { model: ["stage"] },
          columns: { columnVisibilityModel: { stage: false } },
        }}
        defaultGroupingExpansionDepth={-1}
        rowReordering
        processRowUpdate={handleUpdate}
        hideFooter
      />
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </>
  );
}
