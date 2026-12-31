import { Rating } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Hotel {
  id: string;
  name: string;
  score: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Hotel>> = [
  { field: "name", headerName: "Hotel" },
  {
    field: "score",
    headerName: "Score",
    type: "number",
    align: "start",
    editable: true,
    width: 190,
    display: "flex",
    renderCell: ({ value }) => (
      <Rating readOnly size="small" value={Number(value)} />
    ),
    renderEditCell: ({ id, field, value, api }) => (
      <Rating
        aria-label="Score"
        size="small"
        className="h-full px-4"
        value={Number(value)}
        onChange={(_, score) => {
          void api.setEditCellValue({ id, field, value: score });
        }}
      />
    ),
  },
];

const HOTELS: ReadonlyArray<Hotel> = [
  { id: "1", name: "Harbor Hotel", score: 4 },
  { id: "2", name: "Pine Lodge", score: 5 },
  { id: "3", name: "Island Rooms", score: 3 },
];

export default function Stars() {
  return (
    <DataTable label="Hotels" rows={HOTELS} columns={COLUMNS} hideFooter />
  );
}
