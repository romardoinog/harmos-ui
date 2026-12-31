import {
  DataTable,
  type DataTableColumn,
  type ListViewColumn,
} from "@romardoinog/harmos-ui-data-table";

import { FileText } from "lucide-react";

interface SharedFile {
  id: string;
  name: string;
  owner: string;
  size: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<SharedFile>> = [
  { field: "name", headerName: "Name" },
  { field: "owner", headerName: "Owner" },
  { field: "size", headerName: "Size" },
];

const LIST_COLUMN: ListViewColumn<SharedFile> = {
  field: "document",
  renderCell: ({ row }) => (
    <div className="flex items-center gap-3">
      <FileText size={20} className="shrink-0 text-muted" />
      <div className="min-w-0">
        <p className="truncate font-medium">{row.name}</p>
        <p className="truncate text-xs text-muted">
          {row.owner}, {row.size}
        </p>
      </div>
    </div>
  ),
};

const DOCUMENTS: ReadonlyArray<SharedFile> = [
  { id: "1", name: "Floor plan.pdf", owner: "Ana Cruz", size: "2.4 MB" },
  { id: "2", name: "Contract.docx", owner: "Ben Reyes", size: "88 KB" },
  { id: "3", name: "Photos.zip", owner: "Carla Santos", size: "120 MB" },
  { id: "4", name: "Prices.xlsx", owner: "Ana Cruz", size: "64 KB" },
];

export default function Basic() {
  return (
    <DataTable
      label="Shared files"
      rows={DOCUMENTS}
      columns={COLUMNS}
      listView
      listViewColumn={LIST_COLUMN}
      rowHeight={64}
      showToolbar
      checkboxSelection
      hideFooter
    />
  );
}
