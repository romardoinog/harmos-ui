import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  number: string;
  customer: string;
  city: string;
  weight: number;
  note: string;
}

const INITIAL_STATE: DataTableInitialState = {
  columns: { columnVisibilityModel: { weight: false, note: false } },
};

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "number", headerName: "Order" },
  { field: "customer", headerName: "Customer" },
  { field: "city", headerName: "City" },
  { field: "weight", headerName: "Weight in kg", type: "number" },
  { field: "note", headerName: "Note" },
];

const ORDERS: ReadonlyArray<Order> = [
  {
    id: "1",
    number: "A-1041",
    customer: "Ana Cruz",
    city: "Cebu",
    weight: 2.4,
    note: "Leave it at the gate",
  },
  {
    id: "2",
    number: "A-1042",
    customer: "Ben Reyes",
    city: "Manila",
    weight: 11,
    note: "Call first",
  },
  {
    id: "3",
    number: "A-1043",
    customer: "Carla Santos",
    city: "Davao",
    weight: 0.8,
    note: "Gift",
  },
];

export default function HiddenAtStart() {
  return (
    <DataTable
      label="Orders"
      rows={ORDERS}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      showToolbar
      hideFooter
    />
  );
}
