import { useState } from "react";
import { Typography } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Runner {
  id: string;
  name: string;
  club: string;
  distance: number;
  time: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Runner>> = [
  { field: "name", headerName: "Name" },
  { field: "club", headerName: "Club" },
  { field: "distance", headerName: "Distance in km", type: "number" },
  { field: "time", headerName: "Time" },
];

const RUNNERS: ReadonlyArray<Runner> = [
  { id: "1", name: "Ana Cruz", club: "Harbour", distance: 10, time: "48:20" },
  { id: "2", name: "Ben Reyes", club: "Uptown", distance: 21, time: "1:52:07" },
  { id: "3", name: "Ella Ramos", club: "Harbour", distance: 10, time: "51:33" },
];

export default function StoreOrder() {
  const apiRef = useDataTableApiRef<Runner>();
  const [fields, setFields] = useState(COLUMNS.map((column) => column.field));

  function storeOrder() {
    const columns = apiRef.current?.getAllColumns() ?? [];
    setFields(columns.map((column) => column.field));
  }

  return (
    <>
      <DataTable
        label="Runners"
        apiRef={apiRef}
        rows={RUNNERS}
        columns={COLUMNS}
        onColumnOrderChange={storeOrder}
        hideFooter
      />
      <Typography variant="body2" color="muted">
        Stored order: {fields.join(", ")}
      </Typography>
    </>
  );
}
