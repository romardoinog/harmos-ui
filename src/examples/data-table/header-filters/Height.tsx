import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Reading {
  id: string;
  station: string;
  day: number;
  rain: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Reading>> = [
  { field: "station", headerName: "Station" },
  { field: "day", headerName: "Day", type: "number" },
  { field: "rain", headerName: "Rain in mm", type: "number" },
];

const STATIONS = ["Airport", "Harbour", "Mountain"] as const;

const READINGS: ReadonlyArray<Reading> = Array.from(
  { length: 60 },
  (_, index) => ({
    id: String(index + 1),
    station: STATIONS[index % STATIONS.length] ?? "Airport",
    day: Math.floor(index / STATIONS.length) + 1,
    rain: (index * 13) % 47,
  }),
);

export default function Height() {
  return (
    <DataTable
      label="Rain per day"
      rows={READINGS}
      columns={COLUMNS}
      headerFilters
      headerFilterHeight={64}
      height={360}
      pagination={false}
      hideFooter
    />
  );
}
