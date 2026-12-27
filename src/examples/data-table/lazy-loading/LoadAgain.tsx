import { Button } from "@romardoinog/harmos-ui";
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  ROOT_ROW_ID,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface ParkingSpot {
  id: string;
  spot: string;
  checkedAt: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<ParkingSpot>> = [
  { field: "spot", headerName: "Parking spot" },
  { field: "checkedAt", headerName: "Checked at" },
];

const SPOT_COUNT = 200;

/** Stands for your server, which checks each spot at the time of the request. */
const SPOT_SOURCE: DataSource<ParkingSpot> = {
  async getRows({ start, end }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const checkedAt = new Date().toLocaleTimeString();
    const length = Math.min(end + 1, SPOT_COUNT) - start;
    const rows = Array.from({ length }, (_, index) => ({
      id: String(start + index + 1),
      spot: `Spot ${start + index + 1}`,
      checkedAt,
    }));
    return { rows, rowCount: SPOT_COUNT };
  },
};

const ROWS_PER_REQUEST: DataTableInitialState = {
  pagination: { paginationModel: { pageSize: 25 } },
};

export default function LoadAgain() {
  const apiRef = useDataTableApiRef<ParkingSpot>();

  async function checkFirstSpots() {
    await apiRef.current?.dataSource.fetchRows(ROOT_ROW_ID, {
      start: 0,
      end: 4,
      keepRows: true,
      skipCache: true,
    });
  }

  return (
    <>
      <Button variant="outlined" onClick={checkFirstSpots}>
        Check the first 5 spots
      </Button>
      <DataTable
        label="Parking spots"
        apiRef={apiRef}
        dataSource={SPOT_SOURCE}
        lazyLoading
        columns={COLUMNS}
        initialState={ROWS_PER_REQUEST}
        height={400}
        disableColumnSorting
        disableColumnFilter
      />
    </>
  );
}
