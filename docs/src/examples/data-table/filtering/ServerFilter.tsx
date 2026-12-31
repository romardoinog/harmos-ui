import { useEffect, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type FilterItem,
  type FilterModel,
} from "@romardoinog/harmos-ui-data-table";

interface Flight {
  id: string;
  destination: string;
  gate: string;
  status: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Flight>> = [
  { field: "destination", headerName: "To", filterable: false },
  { field: "gate", headerName: "Gate", filterable: false },
  {
    field: "status",
    headerName: "Status",
    type: "singleSelect",
    valueOptions: ["On time", "Delayed", "Cancelled"],
  },
];

const FLIGHTS: ReadonlyArray<Flight> = [
  { id: "1", destination: "Cebu", gate: "A4", status: "On time" },
  { id: "2", destination: "Tokyo", gate: "C1", status: "Delayed" },
  { id: "3", destination: "Singapore", gate: "C7", status: "On time" },
  { id: "4", destination: "Davao", gate: "A9", status: "Cancelled" },
  { id: "5", destination: "Seoul", gate: "C3", status: "Delayed" },
];

const NO_FLIGHTS: ReadonlyArray<Flight> = [];

function passes({ status }: Flight, { operator, value = null }: FilterItem) {
  // A person has not picked a value yet.
  if (value == null) return true;
  const isChosen = Array.isArray(value)
    ? value.includes(status)
    : value === status;
  return operator === "not" ? !isChosen : isChosen;
}

/** Stands for the request to your server. */
async function queryFlights({ items }: FilterModel) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return FLIGHTS.filter((flight) =>
    items.every((item) => passes(flight, item)),
  );
}

export default function ServerFilter() {
  const [filterModel, setFilterModel] = useState<FilterModel>({ items: [] });
  const [answer, setAnswer] = useState<{
    filterModel: FilterModel;
    rows: ReadonlyArray<Flight>;
  } | null>(null);

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      const rows = await queryFlights(filterModel);
      // A newer filter makes this answer old.
      if (isCurrent) setAnswer({ filterModel, rows });
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [filterModel]);

  return (
    <DataTable
      label="Flights"
      rows={answer?.rows ?? NO_FLIGHTS}
      columns={COLUMNS}
      filterMode="server"
      filterModel={filterModel}
      onFilterModelChange={setFilterModel}
      loading={answer?.filterModel !== filterModel}
      loadingRowCount={5}
      disableMultipleColumnsFiltering
      headerFilters
      hideFooter
    />
  );
}
