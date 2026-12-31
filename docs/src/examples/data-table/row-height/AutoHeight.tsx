import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Review {
  id: string;
  guest: string;
  text: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Review>> = [
  { field: "guest", headerName: "Guest", width: 160 },
  { field: "text", headerName: "Review", flex: 1, sortable: false },
];

const REVIEWS: ReadonlyArray<Review> = [
  { id: "1", guest: "Ana Cruz", text: "Clean room and a quiet street." },
  {
    id: "2",
    guest: "Ben Reyes",
    text: "The breakfast was good, but the line was long at eight. We came back at nine and found a free table at the window. The staff brought fresh coffee twice and told us which boat to take to the island.",
  },
  {
    id: "3",
    guest: "Carla Santos",
    text: "The room was ready two hours early. The key card stopped working once, and the desk replaced it in a minute.",
  },
];

export default function AutoHeight() {
  return (
    <DataTable
      label="Reviews"
      rows={REVIEWS}
      columns={COLUMNS}
      getRowHeight={() => "auto"}
      getEstimatedRowHeight={() => 60}
      hideFooter
    />
  );
}
