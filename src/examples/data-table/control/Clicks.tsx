import { useState } from "react";
import { Typography } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  number: string;
  customer: string;
  total: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "number", headerName: "Order" },
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
];

const ORDERS: ReadonlyArray<Order> = [
  { id: "1", number: "A-101", customer: "Ana Cruz", total: 890 },
  { id: "2", number: "A-102", customer: "Ben Reyes", total: 2400 },
  { id: "3", number: "A-103", customer: "Carla Lim", total: 150 },
  { id: "4", number: "A-104", customer: "Dan Garcia", total: 1720 },
];

export default function Clicks() {
  const [order, setOrder] = useState<Order | null>(null);
  return (
    <>
      <DataTable
        label="Orders"
        rows={ORDERS}
        columns={COLUMNS}
        onRowClick={({ row }) => setOrder(row)}
        hideFooter
      />
      <Typography variant="body2" color="muted" role="status">
        {order == null
          ? "Click an order."
          : `${order.number} belongs to ${order.customer}.`}
      </Typography>
    </>
  );
}
