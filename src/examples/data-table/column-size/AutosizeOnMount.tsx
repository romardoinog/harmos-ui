import {
  type AutosizeOptions,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Parcel {
  id: string;
  code: string;
  address: string;
  carrier: string;
}

const AUTOSIZE: AutosizeOptions = { expand: true, includeOutliers: true };

const COLUMNS: ReadonlyArray<DataTableColumn<Parcel>> = [
  { field: "code", headerName: "Code" },
  { field: "address", headerName: "Address" },
  { field: "carrier", headerName: "Carrier" },
];

const PARCELS: ReadonlyArray<Parcel> = [
  {
    id: "1",
    code: "P-1",
    address: "18 Mabini Street, Barangay Poblacion, Makati",
    carrier: "Red Van",
  },
  {
    id: "2",
    code: "P-2",
    address: "7 Osmeña Boulevard, Cebu City",
    carrier: "Sea Post",
  },
  {
    id: "3",
    code: "P-3",
    address: "52 Session Road, Baguio",
    carrier: "Red Van",
  },
];

export default function AutosizeOnMount() {
  return (
    <DataTable
      label="Parcels"
      rows={PARCELS}
      columns={COLUMNS}
      autosizeOnMount
      autosizeOptions={AUTOSIZE}
      layout="table"
      hideFooter
    />
  );
}
