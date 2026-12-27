import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Runner {
  id: string;
  name: string;
  team: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Runner>> = [
  { field: "name", headerName: "Runner" },
  { field: "team", headerName: "Team" },
  { field: "minutes", headerName: "Minutes", type: "number" },
];

const RUNNERS: ReadonlyArray<Runner> = [
  { id: "1", name: "Ana Cruz", team: "Blue", minutes: 52 },
  { id: "2", name: "Ben Reyes", team: "Red", minutes: 47 },
  { id: "3", name: "Carla Lim", team: "Blue", minutes: 61 },
  { id: "4", name: "Dan Garcia", team: "Red", minutes: 44 },
];

export default function Methods() {
  const apiRef = useDataTableApiRef<Runner>();
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.sortColumn("minutes", "asc")}
        >
          Fastest first
        </Button>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.setQuickFilterValues(["Blue"])}
        >
          Only the blue team
        </Button>
        <Button
          variant="text"
          onClick={() => {
            apiRef.current?.setSortModel([]);
            apiRef.current?.setQuickFilterValues([]);
          }}
        >
          Start again
        </Button>
      </div>
      <DataTable
        label="Runners"
        apiRef={apiRef}
        rows={RUNNERS}
        columns={COLUMNS}
        hideFooter
      />
    </>
  );
}
