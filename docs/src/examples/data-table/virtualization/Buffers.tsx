import {
  DataTable,
  type DataTableColumn,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

interface Station {
  id: number;
  name: string;
  /** One count per day of the year. */
  visitors: ReadonlyArray<number>;
}

const DAYS = 365;

function createDayColumn(day: number): DataTableColumn<Station> {
  return {
    field: `day${day + 1}`,
    headerName: `Day ${day + 1}`,
    type: "number",
    width: 100,
    valueGetter: (_, row) => row.visitors[day] ?? null,
  };
}

const COLUMNS: ReadonlyArray<DataTableColumn<Station>> = [
  { field: "name", headerName: "Station", width: 140 },
  ...Array.from({ length: DAYS }, (_, day) => createDayColumn(day)),
];

const STATIONS: ReadonlyArray<Station> = Array.from(
  { length: 1000 },
  (_, index) => ({
    id: index + 1,
    name: `Station ${index + 1}`,
    visitors: Array.from(
      { length: DAYS },
      (_, day) => (index * 31 + day * 17) % 500,
    ),
  }),
);

/** Shows how much of the table is in the page now. */
function RangeFooter() {
  const range = useDataTableValue((_, api) => api.getRenderRange());
  return (
    <p className="text-sm text-muted">
      In the page: {range.lastRowIndex - range.firstRowIndex} of{" "}
      {STATIONS.length} rows, {range.lastColumnIndex - range.firstColumnIndex}{" "}
      of {COLUMNS.length} columns
    </p>
  );
}

const SLOTS = { footer: RangeFooter };

export default function Buffers() {
  return (
    <DataTable
      label="Visitors per day"
      rows={STATIONS}
      columns={COLUMNS}
      layout="table"
      height={400}
      pagination={false}
      rowBufferPx={300}
      columnBufferPx={200}
      slots={SLOTS}
    />
  );
}
