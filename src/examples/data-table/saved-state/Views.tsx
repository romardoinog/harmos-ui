import { useState } from "react";
import { Stack, ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Task {
  id: string;
  name: string;
  owner: string;
  hours: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  { field: "name", headerName: "Task" },
  { field: "owner", headerName: "Owner" },
  { field: "hours", headerName: "Hours", type: "number" },
];

const TASKS: ReadonlyArray<Task> = [
  { id: "1", name: "Paint the wall", owner: "Ana", hours: 5 },
  { id: "2", name: "Fix the door", owner: "Ben", hours: 2 },
  { id: "3", name: "Clean the yard", owner: "Ana", hours: 3 },
  { id: "4", name: "Move the desk", owner: "Carla", hours: 1 },
  { id: "5", name: "Repair the roof", owner: "Ben", hours: 9 },
];

/** Each view names the same parts, so nothing of the last view stays. */
const VIEWS = {
  all: {
    sorting: { sortModel: [] },
    filter: { filterModel: { items: [] } },
    rowGrouping: { model: [] },
  },
  long: {
    sorting: { sortModel: [{ field: "hours", sort: "desc" }] },
    filter: {
      filterModel: { items: [{ field: "hours", operator: ">", value: 2 }] },
    },
    rowGrouping: { model: [] },
  },
  owners: {
    sorting: { sortModel: [] },
    filter: { filterModel: { items: [] } },
    rowGrouping: { model: ["owner"] },
  },
} as const satisfies Readonly<Record<string, DataTableInitialState>>;

type ViewName = keyof typeof VIEWS;

const VIEW_BUTTONS: ReadonlyArray<{ name: ViewName; text: string }> = [
  { name: "all", text: "All tasks" },
  { name: "long", text: "Long tasks" },
  { name: "owners", text: "By owner" },
];

export default function Views() {
  const apiRef = useDataTableApiRef<Task>();
  const [view, setView] = useState<ViewName>("all");
  return (
    <>
      <Stack direction="row">
        <ToggleButtonGroup
          exclusive
          aria-label="View"
          value={view}
          onChange={(_event, value) => {
            const next =
              VIEW_BUTTONS.find(({ name }) => name === value) ?? null;
            if (next == null) return;
            setView(next.name);
            apiRef.current?.restoreState(VIEWS[next.name]);
          }}
        >
          {VIEW_BUTTONS.map(({ name, text }) => (
            <ToggleButton key={name} value={name}>
              {text}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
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
