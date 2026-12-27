import {
  DataTable,
  type DataTableColumn,
  type RowParams,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  address: string;
  note: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "id", headerName: "Order" },
  { field: "customer", headerName: "Customer" },
];

const ORDERS: ReadonlyArray<Order> = [
  {
    id: "1001",
    customer: "Ana Cruz",
    address: "12 Mabini Street, Quezon City",
    note: "Call before the delivery.",
  },
  {
    id: "1002",
    customer: "Ben Reyes",
    address: "48 Rizal Avenue, Manila",
    note: "Leave the box with the guard.",
  },
  {
    id: "1003",
    customer: "Carla Santos",
    address: "7 Luna Road, Cebu City",
    note: "Deliver after five.",
  },
];

function renderDetails({ row }: RowParams<Order>) {
  return (
    <dl className="grid gap-x-6 gap-y-1 p-5 text-sm sm:grid-cols-[auto_1fr]">
      <dt className="text-muted">Address</dt>
      <dd>{row.address}</dd>
      <dt className="text-muted">Note</dt>
      <dd>{row.note}</dd>
    </dl>
  );
}

export default function Basic() {
  return (
    <DataTable
      label="Orders"
      rows={ORDERS}
      columns={COLUMNS}
      getDetailPanelContent={renderDetails}
      getDetailPanelHeight={() => "auto"}
      hideFooter
    />
  );
}
