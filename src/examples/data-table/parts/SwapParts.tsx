import { useMemo, useState } from "react";
import { FormControlLabel, Switch, Typography } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  QuickFilter,
  Toolbar,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

interface Trip {
  id: string;
  city: string;
  nights: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Trip>> = [
  { field: "city", headerName: "City" },
  { field: "nights", headerName: "Nights", type: "number" },
];

const TRIPS: ReadonlyArray<Trip> = [
  { id: "1", city: "Vigan", nights: 3 },
  { id: "2", city: "Dumaguete", nights: 5 },
  { id: "3", city: "Puerto Princesa", nights: 4 },
];

const TripToolbar = () => (
  <Toolbar aria-label="Trips">
    <Typography variant="subtitle1">My trips</Typography>
    <QuickFilter placeholder="Find a city" />
  </Toolbar>
);

function TripFooter() {
  const count = useDataTableValue((_state, table) => table.getRowCount());
  return (
    <Typography variant="body2" className="p-4 text-center">
      {count} trips planned
    </Typography>
  );
}

export default function SwapParts() {
  const [hasToolbar, setHasToolbar] = useState(true);
  const [hasFooter, setHasFooter] = useState(true);
  const slots = useMemo(() => {
    const parts: DataTableSlots = {};
    if (hasToolbar) parts.toolbar = TripToolbar;
    if (hasFooter) parts.footer = TripFooter;
    return parts;
  }, [hasToolbar, hasFooter]);
  return (
    <>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <FormControlLabel
          label="My toolbar"
          control={
            <Switch
              checked={hasToolbar}
              onChange={(_, checked) => setHasToolbar(checked)}
            />
          }
        />
        <FormControlLabel
          label="My footer"
          control={
            <Switch
              checked={hasFooter}
              onChange={(_, checked) => setHasFooter(checked)}
            />
          }
        />
      </div>
      <DataTable
        label="Trips"
        rows={TRIPS}
        columns={COLUMNS}
        slots={slots}
        showToolbar
      />
    </>
  );
}
