import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Measurement {
  id: string;
  sensor: string;
  degrees: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Measurement>> = [
  { field: "id", headerName: "Number", sortable: false, width: 130 },
  { field: "sensor", headerName: "Sensor", sortable: false },
  { field: "degrees", headerName: "Degrees", type: "number" },
];

const SENSORS = ["Kitchen", "Garden", "Garage"] as const;

const MEASUREMENTS: ReadonlyArray<Measurement> = Array.from(
  { length: 500 },
  (_, index) => ({
    id: String(index + 1),
    sensor: SENSORS[index % SENSORS.length] ?? "Kitchen",
    degrees: 12 + ((index * 37) % 25),
  }),
);

/** Stands for your server. */
const MEASUREMENT_SOURCE: DataSource<Measurement> = {
  async getRows({ sortModel: [sortItem = null], start, end }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    let rows = MEASUREMENTS;
    if (sortItem != null) {
      const sign = sortItem.sort === "asc" ? 1 : -1;
      rows = rows.toSorted((a, b) => (a.degrees - b.degrees) * sign);
    }
    return { rows: rows.slice(start, end + 1), rowCount: rows.length };
  },
};

export default function KnownCount() {
  return (
    <DataTable
      label="Measurements"
      dataSource={MEASUREMENT_SOURCE}
      lazyLoading
      columns={COLUMNS}
      height={400}
      disableColumnFilter
    />
  );
}
