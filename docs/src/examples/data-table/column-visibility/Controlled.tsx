import { useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  type ColumnVisibilityModel,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Contact {
  id: string;
  name: string;
  team: string;
  email: string;
  phone: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Contact>> = [
  { field: "name", headerName: "Name" },
  { field: "team", headerName: "Team" },
  { field: "email", headerName: "Email" },
  { field: "phone", headerName: "Phone" },
];

const CONTACTS: ReadonlyArray<Contact> = [
  {
    id: "1",
    name: "Ana Cruz",
    team: "Sales",
    email: "ana@example.com",
    phone: "0900 000 0001",
  },
  {
    id: "2",
    name: "Ben Reyes",
    team: "Support",
    email: "ben@example.com",
    phone: "0900 000 0002",
  },
  {
    id: "3",
    name: "Carla Santos",
    team: "Sales",
    email: "carla@example.com",
    phone: "0900 000 0003",
  },
];

export default function Controlled() {
  const [visibility, setVisibility] = useState<ColumnVisibilityModel>({
    email: false,
    phone: false,
  });
  const hasDetails = visibility.email !== false && visibility.phone !== false;
  return (
    <>
      <FormControlLabel
        label="Email and phone"
        control={
          <Switch
            checked={hasDetails}
            onChange={(_, checked) =>
              setVisibility({ ...visibility, email: checked, phone: checked })
            }
          />
        }
      />
      <DataTable
        label="Contacts"
        rows={CONTACTS}
        columns={COLUMNS}
        columnVisibilityModel={visibility}
        onColumnVisibilityModelChange={setVisibility}
        hideFooter
      />
    </>
  );
}
