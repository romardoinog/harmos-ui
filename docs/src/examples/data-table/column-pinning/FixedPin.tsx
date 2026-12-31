import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Vehicle {
  id: string;
  plate: string;
  model: string;
  driver: string;
  depot: string;
  distance: number;
  service: string;
}

const INITIAL_STATE: DataTableInitialState = {
  pinnedColumns: { start: ["plate"] },
};

const COLUMNS: ReadonlyArray<DataTableColumn<Vehicle>> = [
  { field: "plate", headerName: "Plate", width: 120, pinnable: false },
  { field: "model", headerName: "Model", width: 180 },
  { field: "driver", headerName: "Driver", width: 180 },
  { field: "depot", headerName: "Depot", width: 160 },
  {
    field: "distance",
    headerName: "Distance in km",
    type: "number",
    width: 160,
  },
  { field: "service", headerName: "Next service", width: 160 },
];

const VEHICLES: ReadonlyArray<Vehicle> = [
  {
    id: "1",
    plate: "TST 001",
    model: "Small van",
    driver: "Ana Cruz",
    depot: "Pasig",
    distance: 48200,
    service: "March",
  },
  {
    id: "2",
    plate: "TST 002",
    model: "Truck",
    driver: "Ben Reyes",
    depot: "Laguna",
    distance: 112900,
    service: "January",
  },
  {
    id: "3",
    plate: "TST 003",
    model: "Electric van",
    driver: "Carla Santos",
    depot: "Pasig",
    distance: 9750,
    service: "August",
  },
];

export default function FixedPin() {
  return (
    <DataTable
      label="Vehicles"
      rows={VEHICLES}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      hideFooter
    />
  );
}
