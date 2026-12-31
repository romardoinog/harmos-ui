import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface FileRow {
  id: string;
  name: string;
  /** The names of the folders above it, for example `Photos/Holiday`. Empty at the top. */
  folder: string;
  size: number | null;
  childrenCount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<FileRow>> = [
  { field: "size", headerName: "Size in KB", type: "number" },
];

const NAME_COLUMN: GroupingColumn<FileRow> = { headerName: "Name", flex: 2 };

const FILES: ReadonlyArray<FileRow> = [
  { id: "1", name: "Photos", folder: "", size: null, childrenCount: 2 },
  { id: "2", name: "Invoices", folder: "", size: null, childrenCount: 2 },
  { id: "3", name: "notes.txt", folder: "", size: 4, childrenCount: 0 },
  {
    id: "4",
    name: "Holiday",
    folder: "Photos",
    size: null,
    childrenCount: 2,
  },
  { id: "5", name: "cat.jpg", folder: "Photos", size: 820, childrenCount: 0 },
  {
    id: "6",
    name: "beach.jpg",
    folder: "Photos/Holiday",
    size: 1450,
    childrenCount: 0,
  },
  {
    id: "7",
    name: "hotel.jpg",
    folder: "Photos/Holiday",
    size: 990,
    childrenCount: 0,
  },
  { id: "8", name: "May.pdf", folder: "Invoices", size: 120, childrenCount: 0 },
  {
    id: "9",
    name: "June.pdf",
    folder: "Invoices",
    size: 133,
    childrenCount: 0,
  },
];

/** Stands for your server, which returns the files of one folder. */
const FILE_SOURCE: DataSource<FileRow> = {
  async getRows({ groupKeys }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const folder = groupKeys.join("/");
    const rows = FILES.filter((file) => file.folder === folder);
    return { rows, rowCount: rows.length };
  },
  getGroupKey: (file) => file.name,
  getChildrenCount: (file) => file.childrenCount,
};

export default function Tree() {
  return (
    <DataTable
      label="Files"
      treeData
      dataSource={FILE_SOURCE}
      loadingRowCount={3}
      groupingColDef={NAME_COLUMN}
      columns={COLUMNS}
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
