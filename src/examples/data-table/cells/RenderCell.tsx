import { Avatar, Chip } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Member {
  id: string;
  name: string;
  role: string;
  status: "active" | "invited" | "blocked";
}

const STATUS = {
  active: { label: "Active", color: "success" },
  invited: { label: "Invited", color: "info" },
  blocked: { label: "Blocked", color: "error" },
} as const satisfies Record<Member["status"], object>;

const STATUS_OPTIONS = Object.entries(STATUS).map(([value, { label }]) => ({
  value,
  label,
}));

const COLUMNS: ReadonlyArray<DataTableColumn<Member>> = [
  {
    field: "name",
    headerName: "Member",
    renderCell: ({ row, rowNode, formattedValue }) => {
      // A group or a total has no row of its own, so `row` is empty there.
      if (rowNode.type !== "leaf") return formattedValue;
      return (
        <span className="inline-flex items-center gap-2 align-middle">
          <Avatar size="small">{row.name.charAt(0)}</Avatar>
          {row.name}
        </span>
      );
    },
  },
  { field: "role", headerName: "Role" },
  {
    field: "status",
    headerName: "Status",
    width: 140,
    type: "singleSelect",
    valueOptions: STATUS_OPTIONS,
    renderCell: ({ row, rowNode, formattedValue }) => {
      if (rowNode.type !== "leaf") return formattedValue;
      return (
        <Chip
          label={formattedValue}
          color={STATUS[row.status].color}
          size="small"
        />
      );
    },
  },
];

const MEMBERS: ReadonlyArray<Member> = [
  { id: "1", name: "Ana Cruz", role: "Owner", status: "active" },
  { id: "2", name: "Ben Reyes", role: "Editor", status: "invited" },
  { id: "3", name: "Carla Santos", role: "Editor", status: "active" },
  { id: "4", name: "Dino Garcia", role: "Viewer", status: "blocked" },
];

export default function RenderCell() {
  return (
    <DataTable
      label="Members"
      rows={MEMBERS}
      columns={COLUMNS}
      showToolbar
      hideFooter
    />
  );
}
