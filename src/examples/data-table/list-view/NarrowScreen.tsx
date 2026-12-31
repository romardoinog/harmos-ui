import {
  DataTable,
  type DataTableColumn,
  type ListViewColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Flight {
  id: string;
  from: string;
  to: string;
  departure: string;
  gate: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Flight>> = [
  { field: "id", headerName: "Flight" },
  { field: "from", headerName: "From" },
  { field: "to", headerName: "To" },
  { field: "departure", headerName: "Departure" },
  { field: "gate", headerName: "Gate" },
];

const LIST_COLUMN: ListViewColumn<Flight> = {
  field: "flight",
  renderCell: ({ row }) => (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="truncate font-medium">
          {row.from} to {row.to}
        </p>
        <p className="text-xs text-muted">
          {row.id}, gate {row.gate}
        </p>
      </div>
      <span className="text-lg">{row.departure}</span>
    </div>
  ),
};

const FLIGHTS: ReadonlyArray<Flight> = [
  { id: "AM 12", from: "Manila", to: "Cebu", departure: "08:10", gate: "4" },
  { id: "AM 31", from: "Cebu", to: "Davao", departure: "09:45", gate: "11" },
  { id: "AM 58", from: "Davao", to: "Manila", departure: "12:30", gate: "2" },
];

export default function NarrowScreen() {
  return (
    // The width of a phone, in the middle of the box, so a wide window shows the phone list too.
    <div className="mx-auto max-w-[390px]">
      <DataTable
        label="Flights"
        rows={FLIGHTS}
        columns={COLUMNS}
        listView
        listViewColumn={LIST_COLUMN}
        rowHeight={68}
        hideFooter
      />
    </div>
  );
}
