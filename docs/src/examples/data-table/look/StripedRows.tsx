import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Shipment {
  id: string;
  number: string;
  city: string;
  parcels: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Shipment>> = [
  { field: "number", headerName: "Shipment" },
  { field: "city", headerName: "City" },
  { field: "parcels", headerName: "Parcels", type: "number" },
];

const SHIPMENTS: ReadonlyArray<Shipment> = [
  { id: "1", number: "SH-2041", city: "Cebu", parcels: 12 },
  { id: "2", number: "SH-2042", city: "Davao", parcels: 4 },
  { id: "3", number: "SH-2043", city: "Iloilo", parcels: 27 },
  { id: "4", number: "SH-2044", city: "Baguio", parcels: 9 },
  { id: "5", number: "SH-2045", city: "Manila", parcels: 31 },
  { id: "6", number: "SH-2046", city: "Bacolod", parcels: 6 },
];

export default function StripedRows() {
  return (
    <DataTable
      label="Shipments"
      rows={SHIPMENTS}
      columns={COLUMNS}
      stripedRows
      hideFooter
    />
  );
}
