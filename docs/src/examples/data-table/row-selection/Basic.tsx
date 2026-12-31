import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Plant {
  id: string;
  name: string;
  light: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Plant>> = [
  { field: "name", headerName: "Plant" },
  { field: "light", headerName: "Light" },
];

const PLANTS: ReadonlyArray<Plant> = [
  { id: "1", name: "Fern", light: "Shade" },
  { id: "2", name: "Cactus", light: "Full sun" },
  { id: "3", name: "Orchid", light: "Half shade" },
  { id: "4", name: "Basil", light: "Full sun" },
  { id: "5", name: "Ivy", light: "Shade" },
];

export default function Basic() {
  return <DataTable label="Plants" rows={PLANTS} columns={COLUMNS} />;
}
