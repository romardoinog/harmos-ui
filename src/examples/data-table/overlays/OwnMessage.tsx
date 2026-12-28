import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  TableMessage,
  useDataTable,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  total: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
];

const NO_ORDERS: ReadonlyArray<Order> = [];

const FIRST_ORDERS: ReadonlyArray<Order> = [
  { id: "1", customer: "Ana Reyes", total: 4200 },
];

function NoOrders() {
  const api = useDataTable<Order>();
  return (
    <TableMessage text="No orders yet. The first one shows here.">
      <Button
        variant="contained"
        size="small"
        onClick={() => api.setRows(FIRST_ORDERS)}
      >
        Add an order
      </Button>
    </TableMessage>
  );
}

const SLOTS: DataTableSlots = { noRowsOverlay: NoOrders };

export default function OwnMessage() {
  return (
    <DataTable
      label="Orders"
      rows={NO_ORDERS}
      columns={COLUMNS}
      slots={SLOTS}
      hideFooter
    />
  );
}
