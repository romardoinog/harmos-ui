import {
  DataTable,
  type DataTableColumn,
  type RowPlaceParams,
} from "@romardoinog/harmos-ui-data-table";

interface Trip {
  id: string;
  day: string;
  place: string;
  /** Whether the next row belongs to another day. */
  isLastOfDay: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Trip>> = [
  { field: "day", headerName: "Day", sortable: false },
  { field: "place", headerName: "Place", sortable: false },
];

const TRIPS: ReadonlyArray<Trip> = [
  { id: "1", day: "Monday", place: "Old town", isLastOfDay: false },
  { id: "2", day: "Monday", place: "Fish market", isLastOfDay: true },
  { id: "3", day: "Tuesday", place: "Waterfall", isLastOfDay: true },
  { id: "4", day: "Wednesday", place: "Museum", isLastOfDay: false },
  { id: "5", day: "Wednesday", place: "Harbour", isLastOfDay: true },
];

function getTripSpacing({ row, isLastVisible }: RowPlaceParams<Trip>) {
  return { bottom: row.isLastOfDay && !isLastVisible ? 10 : 0 };
}

export default function Spacing() {
  return (
    <DataTable
      label="Trips"
      rows={TRIPS}
      columns={COLUMNS}
      getRowSpacing={getTripSpacing}
      rowSpacingType="border"
      hideFooter
    />
  );
}
