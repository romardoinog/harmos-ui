import { Button, Stack } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Flight {
  id: string;
  code: string;
  city: string;
  gate: string;
  price: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Flight>> = [
  { field: "code", headerName: "Flight" },
  { field: "city", headerName: "City" },
  { field: "gate", headerName: "Gate" },
  { field: "price", headerName: "Price", type: "number" },
];

const FLIGHTS: ReadonlyArray<Flight> = [
  { id: "1", code: "AM 210", city: "Cebu", gate: "B4", price: 2300 },
  { id: "2", code: "AM 418", city: "Davao", gate: "A1", price: 3150 },
  { id: "3", code: "AM 077", city: "Puerto Princesa", gate: "B9", price: 2780 },
];

export default function MoveByApp() {
  const apiRef = useDataTableApiRef<Flight>();
  return (
    <>
      <Stack direction="row" spacing={2}>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.setColumnIndex("price", 0)}
        >
          Price first
        </Button>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.setColumnIndex("price", 3)}
        >
          Price last
        </Button>
      </Stack>
      <DataTable
        label="Flights"
        apiRef={apiRef}
        rows={FLIGHTS}
        columns={COLUMNS}
        hideFooter
      />
    </>
  );
}
