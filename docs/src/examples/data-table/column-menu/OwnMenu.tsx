import { MenuItem } from "@romardoinog/harmos-ui";
import {
  ColumnMenuItems,
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  useDataTable,
} from "@romardoinog/harmos-ui-data-table";

import { ChevronsLeft } from "lucide-react";

interface Job {
  id: string;
  title: string;
  client: string;
  hours: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Job>> = [
  { field: "title", headerName: "Job" },
  { field: "client", headerName: "Client" },
  { field: "hours", headerName: "Hours", type: "number" },
];

const JOBS: ReadonlyArray<Job> = [
  { id: "1", title: "Paint the lobby", client: "Hotel Luna", hours: 16 },
  { id: "2", title: "Repair the roof", client: "Ana Cruz", hours: 9 },
  { id: "3", title: "Build a terrace", client: "Ben Reyes", hours: 42 },
];

function JobColumnMenu({ field }: { field: string }) {
  const api = useDataTable();
  return (
    <>
      <MenuItem
        icon={<ChevronsLeft />}
        onClick={() => api.setColumnIndex(field, 0)}
      >
        Move to the front
      </MenuItem>
      <ColumnMenuItems field={field} />
    </>
  );
}

const SLOTS: DataTableSlots = { columnMenu: JobColumnMenu };

export default function OwnMenu() {
  return (
    <DataTable
      label="Jobs"
      rows={JOBS}
      columns={COLUMNS}
      slots={SLOTS}
      hideFooter
    />
  );
}
