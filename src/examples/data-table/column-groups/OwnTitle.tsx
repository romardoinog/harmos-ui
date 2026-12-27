import {
  type ColumnGroup,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

import { Thermometer } from "lucide-react";

interface Station {
  id: string;
  name: string;
  morning: number;
  noon: number;
  evening: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Station>> = [
  { field: "name", headerName: "Station" },
  { field: "morning", headerName: "Morning", type: "number" },
  { field: "noon", headerName: "Noon", type: "number" },
  { field: "evening", headerName: "Evening", type: "number" },
];

const GROUPS: ReadonlyArray<ColumnGroup> = [
  {
    groupId: "temperature",
    headerName: "Temperature in °C",
    description: "Measured in the shade, two metres above the ground",
    headerClassName: "text-accent",
    children: [{ field: "morning" }, { field: "noon" }, { field: "evening" }],
    renderHeaderGroup: ({ headerName, fields }) => (
      <span className="flex items-center gap-1.5">
        <Thermometer className="size-4" />
        {headerName} ({fields.length} values)
      </span>
    ),
  },
];

const STATIONS: ReadonlyArray<Station> = [
  { id: "1", name: "Baguio", morning: 15, noon: 23, evening: 18 },
  { id: "2", name: "Manila", morning: 26, noon: 33, evening: 29 },
  { id: "3", name: "Davao", morning: 25, noon: 32, evening: 27 },
];

export default function OwnTitle() {
  return (
    <DataTable
      label="Temperatures"
      rows={STATIONS}
      columns={COLUMNS}
      columnGroupingModel={GROUPS}
      hideFooter
    />
  );
}
