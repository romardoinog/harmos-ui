import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Bus {
  id: string;
  line: string;
  stop: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Bus>> = [
  { field: "line", headerName: "Line", width: 120 },
  { field: "stop", headerName: "Stop" },
  { field: "minutes", headerName: "Minutes left", type: "number" },
];

const LINES = [
  { id: "1", line: "12", stop: "Central Station" },
  { id: "2", line: "27", stop: "City Library" },
  { id: "3", line: "41", stop: "Harbour" },
] as const;

/** Stands for a server whose values change all the time. */
const BUS_SOURCE: DataSource<Bus> = {
  async getRows() {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const rows = LINES.map((line) => ({
      ...line,
      minutes: Math.ceil(Math.random() * 15),
    }));
    return { rows, rowCount: rows.length };
  },
};

export default function Revalidate() {
  return (
    <DataTable
      label="Next buses"
      dataSource={BUS_SOURCE}
      loadingRowCount={3}
      dataSourceRevalidateMs={3000}
      columns={COLUMNS}
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
