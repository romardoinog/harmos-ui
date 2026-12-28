import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type RowSelectionModel,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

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
  { id: "1", sender: "Ana Cruz", subject: "Keys for the office" },
  { id: "2", sender: "Ben Reyes", subject: "Lunch on Friday" },
  { id: "3", sender: "City Library", subject: "Your book is ready" },
  { id: "4", sender: "Carla Santos", subject: "New floor plan" },
];

export default function Checkboxes() {
  const apiRef = useDataTableApiRef<Message>();
  const [messages, setMessages] = useState(MESSAGES);
  const [selection, setSelection] = useState<RowSelectionModel>({
    type: "include",
    ids: new Set(),
  });
  // The ids of an `exclude` model are the rows that are not selected.
  const hasSelection =
    selection.type === "include"
      ? selection.ids.size > 0
      : selection.ids.size < messages.length;

  function archiveSelected() {
    const selected = apiRef.current?.getSelectedRows() ?? null;
    if (selected == null) return;
    setMessages(messages.filter(({ id }) => !selected.has(id)));
  }

  return (
    <DataTable
      label="Messages"
      apiRef={apiRef}
      rows={messages}
      columns={COLUMNS}
      checkboxSelection
      disableRowSelectionOnClick
      onRowSelectionModelChange={setSelection}
      showToolbar
      toolbarActions={
        <Button
          variant="contained"
          size="small"
          disabled={!hasSelection}
          // Archive turns this button off. If no message is left, the keyboard focus stays here.
          focusableWhenDisabled
          onClick={archiveSelected}
        >
          Archive
        </Button>
      }
    />
  );
}
