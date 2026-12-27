import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

import { Clock, MapPin } from "lucide-react";

interface Delivery {
  id: string;
  customer: string;
  place: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Delivery>> = [
  { field: "customer", headerName: "Customer" },
  {
    field: "place",
    headerName: "Place",
    renderHeader: ({ colDef }) => (
      <span className="flex items-center gap-1.5">
        <MapPin className="size-4" />
        {colDef.headerName}
      </span>
    ),
  },
  {
    field: "minutes",
    headerName: "Minutes",
    type: "number",
    renderHeader: ({ colDef }) => (
      <span className="flex items-center gap-1.5">
        <Clock className="size-4" />
        {colDef.headerName}
      </span>
    ),
  },
];

const DELIVERIES: ReadonlyArray<Delivery> = [
  { id: "1", customer: "Ana Cruz", place: "Makati", minutes: 25 },
  { id: "2", customer: "Ben Reyes", place: "Pasig", minutes: 40 },
  { id: "3", customer: "Carla Santos", place: "Taguig", minutes: 15 },
];

export default function OwnTitle() {
  return (
    <DataTable
      label="Deliveries"
      rows={DELIVERIES}
      columns={COLUMNS}
      hideFooter
    />
  );
}
