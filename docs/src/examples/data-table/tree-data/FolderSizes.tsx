import {
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface FileEntry {
  path: string;
  size: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<FileEntry>> = [
  {
    field: "size",
    headerName: "Size",
    type: "number",
    valueFormatter: (value) => `${Number(value)} MB`,
  },
];

const NAME_COLUMN: GroupingColumn<FileEntry> = { headerName: "Name" };

const FILES: ReadonlyArray<FileEntry> = [
  { path: "Videos/Welcome.mp4", size: 420 },
  { path: "Videos/Training/Part 1.mp4", size: 310 },
  { path: "Videos/Training/Part 2.mp4", size: 285 },
  { path: "Reports/2025.pdf", size: 12 },
  { path: "Reports/2026.pdf", size: 9 },
];

const getPath = ({ path }: FileEntry) => path.split("/");

export default function FolderSizes() {
  return (
    <DataTable
      label="Files with their size"
      rows={FILES}
      columns={COLUMNS}
      getRowId={({ path }) => path}
      treeData
      getTreeDataPath={getPath}
      groupingColDef={NAME_COLUMN}
      defaultGroupingExpansionDepth={1}
      initialState={{ aggregation: { model: { size: "sum" } } }}
      hideFooter
    />
  );
}
