import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Seat {
  id: number;
  seat: string;
  guest: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Seat>> = [
  { field: "seat", headerName: "Seat" },
  { field: "guest", headerName: "Guest" },
];

const GUESTS = ["Ana", "Ben", "Carla", "Dan", "Ella"] as const;

const SEATS: ReadonlyArray<Seat> = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  seat: `Row ${Math.floor(index / 8) + 1}, seat ${(index % 8) + 1}`,
  guest: GUESTS[index % GUESTS.length] ?? "Ana",
}));

export default function PageScroll() {
  return (
    <DataTable
      label="Seats"
      rows={SEATS}
      columns={COLUMNS}
      pagination={false}
    />
  );
}
