import { Chip } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  total: number;
  status: "paid" | "open" | "late";
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const STATUS_COLORS = {
  paid: "success",
  open: "info",
  late: "error",
} as const satisfies Record<Order["status"], string>;

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    valueFormatter: (value) => PESOS.format(Number(value)),
  },
  {
    field: "status",
    headerName: "Status",
    renderCell: ({ row, rowNode, formattedValue }) => {
      // A group or a total has no row of its own, so `row` is empty there.
      if (rowNode.type !== "leaf") return formattedValue;
      return (
        <Chip
          label={row.status}
          color={STATUS_COLORS[row.status]}
          size="small"
        />
      );
    },
  },
];

const ORDERS: ReadonlyArray<Order> = [
  { id: "1", customer: "Ana Cruz", total: 12500, status: "paid" },
  { id: "2", customer: "Ben Reyes", total: 830.5, status: "late" },
  { id: "3", customer: "Carla Santos", total: 4200, status: "open" },
];

export default function CustomCells() {
  return (
    <DataTable label="Orders" rows={ORDERS} columns={COLUMNS} hideFooter />
  );
}
