import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Shop {
  id: string;
  region: string;
  city: string;
  shop: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Shop>> = [
  { field: "region", headerName: "Region" },
  { field: "city", headerName: "City" },
  { field: "shop", headerName: "Shop" },
];

const SHOPS: ReadonlyArray<Shop> = [
  { id: "1", region: "Luzon", city: "Manila", shop: "Station" },
  { id: "2", region: "Luzon", city: "Manila", shop: "Riverside" },
  { id: "3", region: "Luzon", city: "Baguio", shop: "Session Road" },
  { id: "4", region: "Visayas", city: "Cebu", shop: "Harbour" },
  { id: "5", region: "Visayas", city: "Cebu", shop: "University" },
  { id: "6", region: "Mindanao", city: "Davao", shop: "Market" },
];

export default function RowSpanning() {
  return (
    <DataTable
      label="Shops"
      rows={SHOPS}
      columns={COLUMNS}
      rowSpanning
      hideFooter
    />
  );
}
