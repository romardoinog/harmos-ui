import {
  type ColumnGroup,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Customer {
  id: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Customer>> = [
  { field: "name", headerName: "Customer" },
  { field: "street", headerName: "Street" },
  { field: "city", headerName: "City" },
  { field: "email", headerName: "Email" },
  { field: "phone", headerName: "Phone" },
];

const GROUPS: ReadonlyArray<ColumnGroup> = [
  {
    groupId: "address",
    headerName: "Address",
    children: [{ field: "street" }, { field: "city" }],
  },
  {
    groupId: "contact",
    headerName: "Contact",
    children: [{ field: "email" }, { field: "phone" }],
  },
];

const CUSTOMERS: ReadonlyArray<Customer> = [
  {
    id: "1",
    name: "Ana Cruz",
    street: "18 Mabini St",
    city: "Makati",
    email: "ana@example.com",
    phone: "0900 000 0001",
  },
  {
    id: "2",
    name: "Ben Reyes",
    street: "7 Osmeña Blvd",
    city: "Cebu",
    email: "ben@example.com",
    phone: "0900 000 0002",
  },
  {
    id: "3",
    name: "Carla Santos",
    street: "52 Session Rd",
    city: "Baguio",
    email: "carla@example.com",
    phone: "0900 000 0003",
  },
];

export default function Basic() {
  return (
    <DataTable
      label="Customers"
      rows={CUSTOMERS}
      columns={COLUMNS}
      columnGroupingModel={GROUPS}
      hideFooter
    />
  );
}
