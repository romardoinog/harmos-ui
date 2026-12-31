import {
  ActionsCell,
  ActionsCellItem,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

import { Trash2 } from "lucide-react";

interface Upload {
  id: string;
  name: string;
  size: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Upload>> = [
  { field: "name", headerName: "File" },
  { field: "size", headerName: "Size", width: 120 },
  {
    field: "actions",
    headerName: "Actions",
    type: "actions",
    width: 100,
    renderCell: (params) => (
      <ActionsCell {...params}>
        <ActionsCellItem
          label={`Delete ${params.row.name}`}
          icon={<Trash2 />}
          onClick={() =>
            params.api.updateRows([{ id: params.row.id, _action: "delete" }])
          }
        />
      </ActionsCell>
    ),
  },
];

const UPLOADS: ReadonlyArray<Upload> = [
  { id: "1", name: "contract.pdf", size: "240 KB" },
  { id: "2", name: "floor-plan.png", size: "1.8 MB" },
  { id: "3", name: "budget.xlsx", size: "96 KB" },
];

export default function Actions() {
  return (
    <DataTable label="Uploads" rows={UPLOADS} columns={COLUMNS} hideFooter />
  );
}
