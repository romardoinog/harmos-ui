import {
  ActionsCell,
  ActionsCellItem,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

import { ArrowDownToLine, ArrowUpToLine } from "lucide-react";

interface Ticket {
  id: string;
  subject: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Ticket>> = [
  { field: "subject", headerName: "Ticket", sortable: false },
  {
    field: "actions",
    headerName: "Actions",
    type: "actions",
    width: 130,
    renderCell: (params) => (
      <ActionsCell {...params}>
        <ActionsCellItem
          label="Move to the top"
          icon={<ArrowUpToLine />}
          onClick={() => params.api.setRowIndex(params.id, 0)}
        />
        <ActionsCellItem
          label="Move to the end"
          icon={<ArrowDownToLine />}
          onClick={() => {
            const lastIndex = params.api.getRowsCount() - 1;
            params.api.setRowIndex(params.id, lastIndex);
          }}
        />
      </ActionsCell>
    ),
  },
];

const TICKETS: ReadonlyArray<Ticket> = [
  { id: "1", subject: "The printer does not start" },
  { id: "2", subject: "New laptop for Ana" },
  { id: "3", subject: "Password for the camera" },
  { id: "4", subject: "Slow network in room 4" },
];

export default function MoveFromCode() {
  return (
    <DataTable label="Tickets" rows={TICKETS} columns={COLUMNS} hideFooter />
  );
}
