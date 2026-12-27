import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Device {
  id: string;
  name: string;
  owner: string;
  system: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Device>> = [
  { field: "name", headerName: "Device", hideable: false },
  { field: "owner", headerName: "Owner" },
  { field: "system", headerName: "System" },
];

const DEVICES: ReadonlyArray<Device> = [
  { id: "1", name: "Laptop 14", owner: "Ana Cruz", system: "Linux" },
  { id: "2", name: "Tablet 3", owner: "Ben Reyes", system: "Android" },
  { id: "3", name: "Laptop 22", owner: "Carla Santos", system: "Windows" },
];

export default function AlwaysShown() {
  return (
    <DataTable
      label="Devices"
      rows={DEVICES}
      columns={COLUMNS}
      showToolbar
      hideFooter
    />
  );
}
