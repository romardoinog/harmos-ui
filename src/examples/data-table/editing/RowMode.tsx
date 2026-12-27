import {
  ActionsCell,
  ActionsCellItem,
  type CellParams,
  DataTable,
  type DataTableColumn,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

import { Check, Pencil, X } from "lucide-react";

interface Employee {
  id: string;
  name: string;
  team: string;
  hours: number;
}

function RowActions(params: CellParams<Employee>) {
  const { id, api } = params;
  const mode = useDataTableValue((_state, table) => table.getRowMode(id));
  if (mode === "view") {
    return (
      <ActionsCell {...params}>
        <ActionsCellItem
          label="Edit"
          icon={<Pencil />}
          onClick={() => api.startRowEditMode({ id, fieldToFocus: "name" })}
        />
      </ActionsCell>
    );
  }
  return (
    <ActionsCell {...params}>
      <ActionsCellItem
        label="Save"
        icon={<Check />}
        onClick={() => api.stopRowEditMode({ id })}
      />
      <ActionsCellItem
        label="Cancel"
        icon={<X />}
        onClick={() => api.stopRowEditMode({ id, ignoreModifications: true })}
      />
    </ActionsCell>
  );
}

const COLUMNS: ReadonlyArray<DataTableColumn<Employee>> = [
  { field: "name", headerName: "Name", editable: true },
  {
    field: "team",
    headerName: "Team",
    type: "singleSelect",
    editable: true,
    valueOptions: ["Design", "Sales", "Support"],
  },
  { field: "hours", headerName: "Hours", type: "number", editable: true },
  {
    field: "actions",
    headerName: "Actions",
    type: "actions",
    width: 120,
    renderCell: (params) => <RowActions {...params} />,
  },
];

const EMPLOYEES: ReadonlyArray<Employee> = [
  { id: "1", name: "Dan Lim", team: "Design", hours: 40 },
  { id: "2", name: "Ella Torres", team: "Support", hours: 24 },
  { id: "3", name: "Franco Diaz", team: "Sales", hours: 32 },
];

export default function RowMode() {
  return (
    <DataTable
      label="Employees"
      rows={EMPLOYEES}
      columns={COLUMNS}
      editMode="row"
      hideFooter
    />
  );
}
