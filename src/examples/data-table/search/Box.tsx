import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Contact {
  id: string;
  name: string;
  company: string;
  city: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Contact>> = [
  { field: "name", headerName: "Name" },
  { field: "company", headerName: "Company" },
  { field: "city", headerName: "City" },
];

const CONTACTS: ReadonlyArray<Contact> = [
  { id: "1", name: "Andrea Lopez", company: "Bright Print", city: "Manila" },
  { id: "2", name: "Benjie Chua", company: "Harbour Foods", city: "Cebu" },
  { id: "3", name: "Cora Aquino", company: "Bright Print", city: "Cebu" },
  { id: "4", name: "Dennis Yap", company: "Green Farm", city: "Davao" },
  { id: "5", name: "Elena Torres", company: "Harbour Foods", city: "Manila" },
];

export default function Box() {
  return (
    <DataTable
      label="Contacts"
      rows={CONTACTS}
      columns={COLUMNS}
      showToolbar
      hideFooter
    />
  );
}
