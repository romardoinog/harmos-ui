import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Review {
  id: string;
  guest: string;
  stars: number;
  comment: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Review>> = [
  { field: "guest", headerName: "Guest", width: 140 },
  { field: "stars", headerName: "Stars", type: "number", width: 90 },
  { field: "comment", headerName: "Comment", type: "longText" },
];

const REVIEWS: ReadonlyArray<Review> = [
  {
    id: "1",
    guest: "Ana Cruz",
    stars: 5,
    comment:
      "The room was quiet and clean. Breakfast started at six, which helped us to catch an early boat. We will come back in the summer with the children.",
  },
  {
    id: "2",
    guest: "Ben Reyes",
    stars: 3,
    comment:
      "The staff was friendly, but the internet stopped twice in the evening. The desk gave us a voucher for lunch after the second time.",
  },
  {
    id: "3",
    guest: "Carla Santos",
    stars: 4,
    comment: "A good place near the beach.",
  },
];

export default function LongText() {
  return (
    <DataTable label="Reviews" rows={REVIEWS} columns={COLUMNS} hideFooter />
  );
}
