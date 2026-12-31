import {
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

import { File, Folder } from "lucide-react";

interface FileEntry {
  path: string;
  changed: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<FileEntry>> = [
  { field: "changed", headerName: "Last change" },
];

const NAME_COLUMN: GroupingColumn<FileEntry> = {
  headerName: "Name",
  hideDescendantCount: true,
  renderCell: ({ rowNode, formattedValue }) => {
    const Icon = rowNode.type === "group" ? Folder : File;
    return (
      <span className="flex items-center gap-2">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted" />
        {formattedValue}
      </span>
    );
  },
};

const FILES: ReadonlyArray<FileEntry> = [
  { path: "Website/index.html", changed: "Today" },
  { path: "Website/styles.css", changed: "Yesterday" },
  { path: "Website/pictures/team.jpg", changed: "12 May" },
  { path: "Website/pictures/office.jpg", changed: "9 May" },
  { path: "Readme.md", changed: "2 May" },
];

const getPath = ({ path }: FileEntry) => path.split("/");

export default function Icons() {
  return (
    <DataTable
      label="Files of the website"
      rows={FILES}
      columns={COLUMNS}
      getRowId={({ path }) => path}
      treeData
      getTreeDataPath={getPath}
      groupingColDef={NAME_COLUMN}
      defaultGroupingExpansionDepth={-1}
      hideFooter
    />
  );
}
