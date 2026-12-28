import { LinearProgress } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Project {
  id: string;
  name: string;
  owner: string;
  /** From 0 to 100. */
  progress: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Project>> = [
  { field: "name", headerName: "Project" },
  { field: "owner", headerName: "Owner" },
  {
    field: "progress",
    headerName: "Progress",
    type: "number",
    align: "start",
    display: "flex",
    renderCell: ({ row, rowNode, formattedValue }) => {
      // A group or a total has no row of its own, so `row` is empty there.
      if (rowNode.type !== "leaf") return formattedValue;
      return (
        <div className="flex flex-auto items-center gap-3">
          <LinearProgress
            aria-label={`Progress of ${row.name}`}
            value={row.progress}
          />
          <span className="w-12 shrink-0 text-end">{row.progress}%</span>
        </div>
      );
    },
  },
];

const PROJECTS: ReadonlyArray<Project> = [
  { id: "1", name: "New website", owner: "Ana Cruz", progress: 80 },
  { id: "2", name: "Office move", owner: "Ben Reyes", progress: 35 },
  { id: "3", name: "Price list", owner: "Carla Santos", progress: 100 },
];

export default function FlexCell() {
  return (
    <DataTable label="Projects" rows={PROJECTS} columns={COLUMNS} hideFooter />
  );
}
