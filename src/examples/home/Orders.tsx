import { useState } from "react";
import {
  Chip,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

type Layout = "auto" | "table" | "cards";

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
    renderCell: ({ row, rowNode, formattedValue }) => {
      // A group or a total has no row of its own, so `row` is empty there.
      if (rowNode.type !== "leaf") return formattedValue;
      return (
        <Chip
          label={row.status}
          size="small"
          variant="outlined"
          color={STATUS_COLORS[row.status]}
        />
      );
    },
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
  ["Hugo Lim", "Davao", 2, 2750, "Open"],
  ["Iris Navarro", "Iloilo", 7, 11300, "Paid"],
  ["Joel Aquino", "Manila", 1, 1200, "Late"],
  ["Karen Tan", "Baguio", 3, 4650, "Paid"],
  ["Leo Mendoza", "Cebu", 9, 15800, "Open"],
  ["Mia Castro", "Manila", 2, 2400, "Paid"],
  ["Noel Rivera", "Davao", 5, 6900, "Late"],
  ["Olga Perez", "Iloilo", 4, 5850, "Paid"],
  ["Paolo Diaz", "Baguio", 1, 800, "Open"],
  ["Queenie Yu", "Manila", 6, 8700, "Paid"],
  ["Rico Bautista", "Cebu", 3, 3950, "Late"],
  ["Sara Villar", "Davao", 8, 13600, "Paid"],
  ["Tony Ocampo", "Iloilo", 2, 1900, "Open"],
  ["Una Salazar", "Manila", 5, 7100, "Paid"],
  ["Victor Go", "Baguio", 4, 6300, "Open"],
  ["Wena Lopez", "Cebu", 1, 1500, "Paid"],
  ["Xander Uy", "Davao", 7, 10450, "Late"],
].map(([customer, city, items, total, status], index) => ({
  id: String(index),
  customer: String(customer),
  city: String(city),
  items: Number(items),
  total: Number(total),
  status: status === "Paid" || status === "Late" ? status : "Open",
}));

const PAGE_SIZES = [5, 10, 25];

const FIVE_ROWS: DataTableInitialState = {
  pagination: { paginationModel: { pageSize: 5 } },
};

export default function Orders() {
  const [layout, setLayout] = useState<Layout>("auto");
  return (
    <Stack spacing={4}>
      <ToggleButtonGroup
        exclusive
        aria-label="Layout of the orders"
        value={layout}
        // A second press on the chosen button gives null, and the switch keeps its value.
        onChange={(_, value) => {
          if (value === "auto" || value === "table" || value === "cards") {
            setLayout(value);
          }
        }}
      >
        <ToggleButton size="small" value="auto">
          Auto
        </ToggleButton>
        <ToggleButton size="small" value="table">
          Table
        </ToggleButton>
        <ToggleButton size="small" value="cards">
          Cards
        </ToggleButton>
      </ToggleButtonGroup>
      <DataTable
        label="Orders"
        rows={ORDERS}
        columns={COLUMNS}
        layout={layout}
        initialState={FIVE_ROWS}
        pageSizeOptions={PAGE_SIZES}
        checkboxSelection
        showToolbar
      />
    </Stack>
  );
}
