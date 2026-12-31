import { useState } from "react";
import { Stack, ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type RowGroupingModel,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: string;
  name: string;
  status: string;
  owner: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "name", headerName: "Task", groupable: false },
  { field: "status", headerName: "Status" },
  { field: "owner", headerName: "Owner" },
];

const TASKS: ReadonlyArray<Task> = [
  { id: "1", name: "Order the paper", status: "Done", owner: "Ana" },
  { id: "2", name: "Print the posters", status: "Open", owner: "Ben" },
  { id: "3", name: "Book the room", status: "Open", owner: "Ana" },
  { id: "4", name: "Call the printer", status: "Done", owner: "Ben" },
  { id: "5", name: "Send the invitations", status: "Open", owner: "Carla" },
];

export default function ChooseGroups() {
  const [groups, setGroups] = useState<RowGroupingModel>(["status"]);
  return (
    <>
      <Stack direction="row">
        <ToggleButtonGroup
          aria-label="Group by"
          value={groups}
          onChange={(_event, fields) => setGroups(fields)}
        >
          <ToggleButton value="status">Status</ToggleButton>
          <ToggleButton value="owner">Owner</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <DataTable
        label="Tasks"
        rows={TASKS}
        columns={COLUMNS}
        rowGroupingModel={groups}
        onRowGroupingModelChange={setGroups}
        defaultGroupingExpansionDepth={-1}
        hideFooter
      />
    </>
  );
}
