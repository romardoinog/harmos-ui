import { useState } from "react";
import { Stack, ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type ListViewColumn,
} from "@romardoinog/harmos-ui-data-table";

import { List, Table } from "lucide-react";

interface Contact {
  id: string;
  name: string;
  company: string;
  phone: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Contact>> = [
  { field: "name", headerName: "Name" },
  { field: "company", headerName: "Company" },
  { field: "phone", headerName: "Phone" },
];

const LIST_COLUMN: ListViewColumn<Contact> = {
  field: "contact",
  renderCell: ({ row }) => (
    <>
      <p className="truncate font-medium">{row.name}</p>
      <p className="truncate text-xs text-muted">
        {row.company}, {row.phone}
      </p>
    </>
  ),
};

const CONTACTS: ReadonlyArray<Contact> = [
  { id: "1", name: "Ella Lim", company: "Lim Hardware", phone: "555 0101" },
  { id: "2", name: "Felix Ong", company: "Ong Print", phone: "555 0102" },
  { id: "3", name: "Grace Tan", company: "Tan Foods", phone: "555 0103" },
];

export default function ViewSwitch() {
  const [view, setView] = useState("list");
  const isList = view === "list";
  return (
    <>
      <Stack direction="row">
        <ToggleButtonGroup
          exclusive
          aria-label="View of the contacts"
          value={view}
          onChange={(_, value) => {
            if (value != null) setView(value);
          }}
        >
          <ToggleButton value="table">
            <Table />
            Table
          </ToggleButton>
          <ToggleButton value="list">
            <List />
            List
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <DataTable
        label="Contacts"
        rows={CONTACTS}
        columns={COLUMNS}
        listView={isList}
        listViewColumn={LIST_COLUMN}
        layout="table"
        rowHeight={isList ? 60 : 44}
        hideFooter
      />
    </>
  );
}
