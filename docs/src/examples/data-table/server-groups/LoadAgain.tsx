import { Button } from "@romardoinog/harmos-ui";
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface QueueRow {
  id: string;
  name: string;
  waiting: number | null;
  queueCount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<QueueRow>> = [
  { field: "waiting", headerName: "People waiting", type: "number" },
  {
    field: "reload",
    headerName: "Reload",
    type: "custom",
    // Without the dash, the card of a desk would show the title "Reload" alone.
    renderCell: ({ id, row, api, tabIndex }) =>
      row.queueCount === 0 ? (
        "—"
      ) : (
        <Button
          size="small"
          tabIndex={tabIndex}
          aria-label={`Load ${row.name} again`}
          onClick={() => void api.dataSource.fetchRows(id, { skipCache: true })}
        >
          Load again
        </Button>
      ),
  },
];

const NAME_COLUMN: GroupingColumn<QueueRow> = {
  headerName: "Desk",
  hideDescendantCount: true,
};

const OFFICES: ReadonlyArray<QueueRow> = [
  { id: "city-hall", name: "City Hall", waiting: null, queueCount: 2 },
  { id: "post-office", name: "Post Office", waiting: null, queueCount: 2 },
];

/** Stands for a server whose values change all the time. */
const QUEUE_SOURCE: DataSource<QueueRow> = {
  async getRows({ groupKeys: [office = null] }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (office == null) return { rows: OFFICES, rowCount: OFFICES.length };
    const rows = ["Desk 1", "Desk 2"].map((name) => ({
      id: `${office}/${name}`,
      name,
      waiting: Math.floor(Math.random() * 20),
      queueCount: 0,
    }));
    return { rows, rowCount: rows.length };
  },
  getGroupKey: (row) => row.name,
  getChildrenCount: (row) => row.queueCount,
};

export default function LoadAgain() {
  return (
    <DataTable
      label="Queues"
      treeData
      dataSource={QUEUE_SOURCE}
      loadingRowCount={2}
      groupingColDef={NAME_COLUMN}
      defaultGroupingExpansionDepth={1}
      columns={COLUMNS}
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
