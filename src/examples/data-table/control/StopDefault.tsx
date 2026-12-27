import {
  type CellParams,
  DataTable,
  type DataTableColumn,
  type TableDomEvent,
} from "@romardoinog/harmos-ui-data-table";

interface Seat {
  id: string;
  seat: string;
  guest: string;
  isFixed: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Seat>> = [
  { field: "seat", headerName: "Seat" },
  { field: "guest", headerName: "Guest", editable: true },
  { field: "isFixed", headerName: "Fixed", type: "boolean" },
];

const SEATS: ReadonlyArray<Seat> = [
  { id: "1", seat: "A1", guest: "Ana Cruz", isFixed: true },
  { id: "2", seat: "A2", guest: "Ben Reyes", isFixed: false },
  { id: "3", seat: "B1", guest: "Carla Lim", isFixed: false },
  { id: "4", seat: "B2", guest: "Dan Garcia", isFixed: true },
];

/** A double click opens the editor. The table skips that for a fixed seat. */
function keepFixedSeats({ row }: CellParams<Seat>, event: TableDomEvent) {
  if (row.isFixed) event.defaultTablePrevented = true;
}

export default function StopDefault() {
  return (
    <DataTable
      label="Seats"
      rows={SEATS}
      columns={COLUMNS}
      onCellDoubleClick={keepFixedSeats}
      hideFooter
    />
  );
}
