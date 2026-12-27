import {
  ActionsCell,
  ActionsCellItem,
  type CellParams,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

import { Copy, Mail, Star, Trash2 } from "lucide-react";

interface Client {
  id: string;
  name: string;
  email: string;
  isFavourite: boolean;
}

function ClientActions(params: CellParams<Client>) {
  const { row, api } = params;
  return (
    <ActionsCell {...params}>
      <ActionsCellItem
        label={`Write to ${row.name}`}
        icon={<Mail />}
        href={`mailto:${row.email}`}
      />
      <ActionsCellItem
        label={row.isFavourite ? "Remove from favourites" : "Add to favourites"}
        icon={<Star className={row.isFavourite ? "fill-current" : ""} />}
        onClick={() =>
          api.updateRows([{ id: row.id, isFavourite: !row.isFavourite }])
        }
      />
      <ActionsCellItem
        label="Duplicate"
        icon={<Copy />}
        showInMenu
        onClick={() => api.updateRows([{ ...row, id: crypto.randomUUID() }])}
      />
      <ActionsCellItem
        label="Delete"
        icon={<Trash2 />}
        showInMenu
        onClick={() => api.updateRows([{ id: row.id, _action: "delete" }])}
      />
    </ActionsCell>
  );
}

const COLUMNS: ReadonlyArray<DataTableColumn<Client>> = [
  { field: "name", headerName: "Client" },
  { field: "email", headerName: "Email" },
  {
    field: "isFavourite",
    headerName: "Favourite",
    type: "boolean",
    width: 110,
  },
  {
    field: "actions",
    headerName: "Actions",
    type: "actions",
    width: 150,
    renderCell: (params) => <ClientActions {...params} />,
  },
];

const CLIENTS: ReadonlyArray<Client> = [
  { id: "1", name: "Ana Cruz", email: "ana@example.com", isFavourite: true },
  { id: "2", name: "Ben Reyes", email: "ben@example.com", isFavourite: false },
  {
    id: "3",
    name: "Ella Ramos",
    email: "ella@example.com",
    isFavourite: false,
  },
];

export default function Actions() {
  return (
    <DataTable label="Clients" rows={CLIENTS} columns={COLUMNS} hideFooter />
  );
}
