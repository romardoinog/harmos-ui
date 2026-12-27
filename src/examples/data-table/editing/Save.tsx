import { useSnackbar } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Contact {
  id: string;
  name: string;
  phone: string;
  version: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Contact>> = [
  { field: "name", headerName: "Name", editable: true },
  { field: "phone", headerName: "Phone", editable: true },
  { field: "version", headerName: "Version", type: "number", width: 110 },
];

const CONTACTS: ReadonlyArray<Contact> = [
  { id: "1", name: "Ana Cruz", phone: "0917 555 0101", version: 1 },
  { id: "2", name: "Ben Reyes", phone: "0918 555 0134", version: 4 },
  { id: "3", name: "Carla Santos", phone: "0920 555 0178", version: 2 },
];

/** Stands for the request to your server. It returns the row that the server stored. */
async function saveContact(contact: Contact): Promise<Contact> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return { ...contact, version: contact.version + 1 };
}

export default function Save() {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <DataTable
      label="Contacts"
      rows={CONTACTS}
      columns={COLUMNS}
      hideFooter
      processRowUpdate={async (newRow) => {
        const savedRow = await saveContact(newRow);
        enqueueSnackbar({
          message: `${savedRow.name} is saved.`,
          severity: "success",
        });
        return savedRow;
      }}
    />
  );
}
