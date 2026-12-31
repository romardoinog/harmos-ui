import { useState } from "react";
import { Select } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableProps,
} from "@romardoinog/harmos-ui-data-table";

interface Parcel {
  id: string;
  receiver: string;
  city: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Parcel>> = [
  { field: "receiver", headerName: "Receiver" },
  { field: "city", headerName: "City" },
];

const PARCELS: ReadonlyArray<Parcel> = [
  { id: "1", receiver: "Ana Reyes", city: "Cebu" },
  { id: "2", receiver: "Ben Santos", city: "Davao" },
  { id: "3", receiver: "Carla Lim", city: "Iloilo" },
  { id: "4", receiver: "Dan Cruz", city: "Baguio" },
];

const NO_PARCELS: ReadonlyArray<Parcel> = [];

const STATES = [
  { value: "noRows", label: "No rows" },
  { value: "noResults", label: "No results" },
  { value: "noColumns", label: "No columns" },
  { value: "emptyPivot", label: "Empty pivot" },
  { value: "loading", label: "Loading, no rows yet" },
  { value: "loadingMore", label: "Loading, with old rows" },
] as const;

type StateName = (typeof STATES)[number]["value"];

/** The props that lead to each state. */
const PROPS: Readonly<Record<StateName, Partial<DataTableProps<Parcel>>>> = {
  noRows: { rows: NO_PARCELS },
  noResults: { filterModel: { items: [], quickFilterValues: ["Manila"] } },
  noColumns: { columnVisibilityModel: { receiver: false, city: false } },
  emptyPivot: {
    pivotActive: true,
    pivotModel: { rows: [], columns: [], values: [] },
  },
  loading: { rows: NO_PARCELS, loading: true },
  loadingMore: { loading: true },
};

export default function AllStates() {
  const [state, setState] = useState<StateName>("noRows");
  return (
    <>
      <Select
        label="State"
        className="w-full max-w-60"
        options={STATES}
        value={state}
        onChange={(_, value) => {
          if (value != null) setState(value);
        }}
      />
      <DataTable
        // A new table for each state, because the states set different props.
        key={state}
        label="Parcels"
        rows={PARCELS}
        columns={COLUMNS}
        hideFooter
        {...PROPS[state]}
      />
    </>
  );
}
