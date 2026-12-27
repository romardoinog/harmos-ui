import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Reading {
  id: number;
  sensor: string;
  place: string;
  degrees: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Reading>> = [
  { field: "id", headerName: "Number", type: "number", width: 120 },
  { field: "sensor", headerName: "Sensor" },
  { field: "place", headerName: "Place" },
  { field: "degrees", headerName: "Degrees", type: "number" },
];

const PLACES = ["Roof", "Cellar", "Kitchen", "Garden", "Garage"] as const;

const READINGS: ReadonlyArray<Reading> = Array.from(
  { length: 100_000 },
  (_, index) => ({
    id: index + 1,
    sensor: `S-${(index % 480) + 1}`,
    place: PLACES[index % PLACES.length] ?? "Roof",
    degrees: 15 + ((index * 7) % 20),
  }),
);

export default function LongTable() {
  return (
    <DataTable
      label="Readings"
      rows={READINGS}
      columns={COLUMNS}
      height={480}
      pagination={false}
      showToolbar
    />
  );
}
