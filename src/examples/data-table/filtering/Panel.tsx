import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Part {
  id: string;
  name: string;
  category: string;
  quantity: number;
  arrivedOn: Date;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Part>> = [
  { field: "name", headerName: "Part" },
  {
    field: "category",
    headerName: "Category",
    type: "singleSelect",
    valueOptions: ["Brakes", "Lights", "Wheels"],
  },
  { field: "quantity", headerName: "Quantity", type: "number" },
  { field: "arrivedOn", headerName: "Arrived", type: "date" },
];

const PARTS: ReadonlyArray<Part> = [
  {
    id: "1",
    name: "Brake pad",
    category: "Brakes",
    quantity: 64,
    arrivedOn: new Date(2026, 1, 3),
  },
  {
    id: "2",
    name: "Brake cable",
    category: "Brakes",
    quantity: 12,
    arrivedOn: new Date(2026, 2, 18),
  },
  {
    id: "3",
    name: "Front light",
    category: "Lights",
    quantity: 8,
    arrivedOn: new Date(2026, 2, 25),
  },
  {
    id: "4",
    name: "Spoke",
    category: "Wheels",
    quantity: 420,
    arrivedOn: new Date(2026, 0, 14),
  },
  {
    id: "5",
    name: "Tyre",
    category: "Wheels",
    quantity: 17,
    arrivedOn: new Date(2026, 4, 6),
  },
];

const FEW_LEFT: DataTableInitialState = {
  filter: {
    filterModel: {
      items: [{ id: 1, field: "quantity", operator: "<", value: 20 }],
    },
  },
};

export default function Panel() {
  return (
    <DataTable
      label="Bicycle parts"
      rows={PARTS}
      columns={COLUMNS}
      initialState={FEW_LEFT}
      showToolbar
      hideFooter
    />
  );
}
