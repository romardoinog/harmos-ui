import {
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface FileEntry {
  path: string;
  kind: string;
  owner: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<FileEntry>> = [
  { field: "kind", headerName: "Kind" },
  { field: "owner", headerName: "Owner" },
];

const NAME_COLUMN: GroupingColumn<FileEntry> = { headerName: "Name" };

const FILES: ReadonlyArray<FileEntry> = [
  { path: "Contracts/2025/Lease.pdf", kind: "PDF", owner: "Ana" },
  { path: "Contracts/2026/Lease.pdf", kind: "PDF", owner: "Ana" },
  { path: "Contracts/2026/Cleaning.pdf", kind: "PDF", owner: "Ben" },
  { path: "Photos/Entrance.jpg", kind: "Picture", owner: "Carla" },
  { path: "Photos/Garden.jpg", kind: "Picture", owner: "Carla" },
  { path: "Notes.txt", kind: "Text", owner: "Ben" },
];

const getPath = ({ path }: FileEntry) => path.split("/");

export default function Folders() {
  return (
    <DataTable
      label="Files"
      rows={FILES}
      columns={COLUMNS}
      getRowId={({ path }) => path}
      treeData
      getTreeDataPath={getPath}
      groupingColDef={NAME_COLUMN}
      defaultGroupingExpansionDepth={1}
      hideFooter
    />
  );
}
