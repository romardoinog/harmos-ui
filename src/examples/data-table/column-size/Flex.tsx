import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Mail {
  id: string;
  sender: string;
  subject: string;
  folder: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Mail>> = [
  { field: "sender", headerName: "From", flex: 1, minWidth: 140 },
  { field: "subject", headerName: "Subject", flex: 2, minWidth: 200 },
  { field: "folder", headerName: "Folder", width: 120 },
];

const MAILS: ReadonlyArray<Mail> = [
  {
    id: "1",
    sender: "Ana Cruz",
    subject: "The contract for the new office",
    folder: "Inbox",
  },
  {
    id: "2",
    sender: "Ben Reyes",
    subject: "Photos of the team lunch",
    folder: "Archive",
  },
  {
    id: "3",
    sender: "Carla Santos",
    subject: "Question about the March invoice",
    folder: "Inbox",
  },
];

export default function Flex() {
  return (
    <DataTable
      label="Mails"
      rows={MAILS}
      columns={COLUMNS}
      layout="table"
      hideFooter
    />
  );
}
