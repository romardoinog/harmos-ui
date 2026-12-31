import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Customer {
  id: string;
  name: string;
  address: { street: string; city: string };
}

const COLUMNS: ReadonlyArray<DataTableColumn<Customer>> = [
  { field: "name", headerName: "Customer" },
  {
    field: "street",
    headerName: "Street",
    editable: true,
    valueGetter: (_value, row) => row.address.street,
    valueSetter: (value, row) => ({
      ...row,
      address: { ...row.address, street: String(value) },
    }),
  },
  {
    field: "city",
    headerName: "City",
    editable: true,
    valueGetter: (_value, row) => row.address.city,
    valueSetter: (value, row) => ({
      ...row,
      address: { ...row.address, city: String(value) },
    }),
  },
];

const CUSTOMERS: ReadonlyArray<Customer> = [
  {
    id: "1",
    name: "Mango Cafe",
    address: { street: "12 Mabini Street", city: "Cebu City" },
  },
  {
    id: "2",
    name: "Luna Books",
    address: { street: "8 Session Road", city: "Baguio" },
  },
  {
    id: "3",
    name: "Harbor Hotel",
    address: { street: "3 Bonifacio Drive", city: "Manila" },
  },
];

export default function OwnPlace() {
  return (
    <DataTable
      label="Customers"
      rows={CUSTOMERS}
      columns={COLUMNS}
      hideFooter
    />
  );
}
