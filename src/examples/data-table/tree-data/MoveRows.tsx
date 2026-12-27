import {
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Page {
  id: string;
  path: ReadonlyArray<string>;
  author: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Page>> = [
  { field: "author", headerName: "Author" },
];

const TITLE_COLUMN: GroupingColumn<Page> = { headerName: "Page" };

const PAGES: ReadonlyArray<Page> = [
  { id: "1", path: ["Handbook"], author: "Ana" },
  { id: "2", path: ["Handbook", "Holidays"], author: "Ana" },
  { id: "3", path: ["Handbook", "Travel"], author: "Ben" },
  { id: "4", path: ["Projects"], author: "Carla" },
  { id: "5", path: ["Projects", "New office"], author: "Dan" },
];

const getPath = ({ path }: Page) => path;
const setPath = (path: ReadonlyArray<string>, page: Page) => ({
  ...page,
  path,
});

export default function MoveRows() {
  return (
    <DataTable
      label="Pages"
      rows={PAGES}
      columns={COLUMNS}
      treeData
      getTreeDataPath={getPath}
      setTreeDataPath={setPath}
      rowReordering
      groupingColDef={TITLE_COLUMN}
      defaultGroupingExpansionDepth={-1}
      hideFooter
    />
  );
}
