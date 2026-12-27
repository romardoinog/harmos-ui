import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  DensityMenu,
  QuickFilter,
  Toolbar,
  ToolbarButton,
  useDataTable,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

import { Trash2 } from "lucide-react";

interface Message {
  id: string;
  sender: string;
  subject: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Message>> = [
  { field: "sender", headerName: "From" },
  { field: "subject", headerName: "Subject" },
];

const MESSAGES: ReadonlyArray<Message> = [
  { id: "1", sender: "Ana Cruz", subject: "Lunch on Friday" },
  { id: "2", sender: "City Library", subject: "Your book is ready" },
  { id: "3", sender: "Ben Reyes", subject: "Photos of the trip" },
  { id: "4", sender: "Bike Shop", subject: "Your repair is done" },
];

function MessageToolbar() {
  const api = useDataTable();
  const count = useDataTableValue((_state, table) => {
    return table.getSelectedRows().size;
  });

  function deleteSelected() {
    const ids = [...api.getSelectedRows().keys()];
    api.updateRows(ids.map((id) => ({ id, _action: "delete" })));
  }

  if (count === 0) {
    return (
      <Toolbar aria-label="Messages">
        <QuickFilter placeholder="Search the messages" />
        <DensityMenu />
      </Toolbar>
    );
  }
  return (
    <Toolbar aria-label="Selected messages">
      <span className="px-2 text-sm text-muted">{count} selected</span>
      <ToolbarButton
        color="error"
        startIcon={<Trash2 />}
        onClick={deleteSelected}
      >
        Delete
      </ToolbarButton>
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: MessageToolbar };

export default function SelectionToolbar() {
  return (
    <DataTable
      label="Messages"
      rows={MESSAGES}
      columns={COLUMNS}
      checkboxSelection
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
