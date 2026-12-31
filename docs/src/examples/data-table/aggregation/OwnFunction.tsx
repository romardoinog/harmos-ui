import {
  AGGREGATION_FUNCTIONS,
  type AggregationFunction,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Room {
  id: string;
  name: string;
  seats: number;
  status: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Room>> = [
  { field: "name", headerName: "Room" },
  { field: "seats", headerName: "Seats", type: "number" },
  { field: "status", headerName: "Status" },
];

const ROOMS: ReadonlyArray<Room> = [
  { id: "1", name: "Mango", seats: 12, status: "Free" },
  { id: "2", name: "Papaya", seats: 6, status: "Taken" },
  { id: "3", name: "Guava", seats: 20, status: "Free" },
  { id: "4", name: "Lychee", seats: 4, status: "Free" },
  { id: "5", name: "Banana", seats: 8, status: "Taken" },
];

const countFree: AggregationFunction<Room> = {
  label: "free",
  columnTypes: ["string"],
  apply: ({ values }) => values.filter((value) => value === "Free").length,
  valueFormatter: (value) => `${Number(value)} free`,
  hasCellUnit: false,
};

const FUNCTIONS: Readonly<Record<string, AggregationFunction<Room>>> = {
  ...AGGREGATION_FUNCTIONS,
  countFree,
};

export default function OwnFunction() {
  return (
    <DataTable
      label="Rooms"
      rows={ROOMS}
      columns={COLUMNS}
      aggregationFunctions={FUNCTIONS}
      initialState={{
        aggregation: { model: { seats: "max", status: "countFree" } },
      }}
      hideFooter
    />
  );
}
