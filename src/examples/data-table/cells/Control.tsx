import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Article {
  id: string;
  name: string;
  pieces: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Article>> = [
  { field: "name", headerName: "Article" },
  { field: "pieces", headerName: "Pieces", type: "number", width: 120 },
  {
    field: "add",
    headerName: "Order",
    width: 140,
    sortable: false,
    filterable: false,
    renderCell: ({ row, api, tabIndex }) => (
      <Button
        size="small"
        variant="text"
        tabIndex={tabIndex}
        aria-label={`Add 10 pieces of ${row.name}`}
        onClick={() =>
          api.updateRows([{ id: row.id, pieces: row.pieces + 10 }])
        }
      >
        Add 10
      </Button>
    ),
  },
];

const ARTICLES: ReadonlyArray<Article> = [
  { id: "1", name: "Envelopes", pieces: 40 },
  { id: "2", name: "Printer paper", pieces: 12 },
  { id: "3", name: "Pens", pieces: 75 },
];

export default function Control() {
  return (
    <DataTable label="Articles" rows={ARTICLES} columns={COLUMNS} hideFooter />
  );
}
