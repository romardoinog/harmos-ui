import { Chip } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

type Status = "Paid" | "Open" | "Late";

interface Order {
  id: string;
  customer: string;
  city: string;
  items: number;
  total: number;
  status: Status;
}

const STATUS_COLORS = {
  Paid: "success",
  Open: "info",
  Late: "error",
} as const satisfies Record<Status, string>;

const PESO = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "city", headerName: "City" },
  { field: "items", headerName: "Items", type: "number", width: 110 },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    width: 140,
    valueFormatter: (value) => PESO.format(Number(value)),
  },
  {
    field: "status",
    headerName: "Status",
    width: 120,
    renderCell: ({ row }) => (
      <Chip label={row.status} size="small" color={STATUS_COLORS[row.status]} />
    ),
  },
];

const ORDERS: ReadonlyArray<Order> = [
  ["Ana Reyes", "Cebu", 3, 4200, "Paid"],
  ["Ben Cruz", "Davao", 1, 950, "Open"],
  ["Carla Santos", "Manila", 8, 12400, "Paid"],
  ["Dino Garcia", "Iloilo", 2, 3100, "Late"],
  ["Ella Ramos", "Baguio", 5, 7650, "Paid"],
  ["Felix Torres", "Manila", 4, 5200, "Open"],
  ["Gina Flores", "Cebu", 6, 9800, "Paid"],
].map(([customer, city, items, total, status], index) => ({
  id: String(index),
  customer: String(customer),
  city: String(city),
  items: Number(items),
  total: Number(total),
  status: status === "Paid" || status === "Late" ? status : "Open",
}));

export default function Orders() {
  return (
    <DataTable
      label="Orders"
      rows={ORDERS}
      columns={COLUMNS}
      checkboxSelection
      showToolbar
    />
  );
}
