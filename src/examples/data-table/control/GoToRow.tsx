import { useState } from "react";
import { Button, NumberField } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Locker {
  id: number;
  name: string;
  floor: number;
}

const LOCKER_COUNT = 500;

const COLUMNS: ReadonlyArray<DataTableColumn<Locker>> = [
  { field: "name", headerName: "Locker" },
  { field: "floor", headerName: "Floor", type: "number" },
];

const LOCKERS: ReadonlyArray<Locker> = Array.from(
  { length: LOCKER_COUNT },
  (_, index) => ({
    id: index + 1,
    name: `Locker ${index + 1}`,
    floor: Math.floor(index / 100) + 1,
  }),
);

export default function GoToRow() {
  const apiRef = useDataTableApiRef<Locker>();
  const [locker, setLocker] = useState<number | null>(320);
  return (
    <>
      <NumberField
        label="Locker"
        value={locker}
        min={1}
        max={LOCKER_COUNT}
        onChange={(_event, value) => setLocker(value)}
      />
      <Button
        variant="contained"
        disabled={locker == null}
        onClick={() => {
          if (locker != null) apiRef.current?.setCellFocus(locker, "name");
        }}
      >
        Go to the locker
      </Button>
      <DataTable
        label="Lockers"
        apiRef={apiRef}
        rows={LOCKERS}
        columns={COLUMNS}
        pagination={false}
        height={360}
      />
    </>
  );
}
