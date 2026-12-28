import { useState } from "react";
import { Button, CircularProgress } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

interface Flight {
  id: string;
  city: string;
  gate: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Flight>> = [
  { field: "city", headerName: "City" },
  { field: "gate", headerName: "Gate", type: "number" },
];

const FLIGHTS: ReadonlyArray<Flight> = [
  { id: "1", city: "Cebu", gate: 4 },
  { id: "2", city: "Davao", gate: 11 },
  { id: "3", city: "Iloilo", gate: 7 },
  { id: "4", city: "Puerto Princesa", gate: 2 },
];

function FlightsLoading() {
  const count = useDataTableValue((_state, api) => api.getRowsCount());
  return (
    <div
      role="status"
      className="grid h-full content-center justify-items-center gap-3 bg-card/80 text-sm"
    >
      <CircularProgress aria-hidden="true" />
      Checking {count} flights
    </div>
  );
}

const SLOTS: DataTableSlots = { loadingOverlay: FlightsLoading };

export default function OwnLoading() {
  const [isLoading, setIsLoading] = useState(false);

  /** Stands for the request to your server. */
  function checkFlights() {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 2000);
  }

  return (
    <>
      <Button
        variant="outlined"
        loading={isLoading}
        // `loading` turns the button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={checkFlights}
      >
        Check the flights
      </Button>
      <DataTable
        label="Flights"
        rows={FLIGHTS}
        columns={COLUMNS}
        loading={isLoading}
        slots={SLOTS}
        hideFooter
      />
    </>
  );
}
