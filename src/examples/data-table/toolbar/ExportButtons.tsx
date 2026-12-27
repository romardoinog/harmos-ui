import {
  type CsvExportOptions,
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  ExportCsvTrigger,
  ExportPrintTrigger,
  Toolbar,
} from "@romardoinog/harmos-ui-data-table";

interface Member {
  id: string;
  name: string;
  email: string;
  since: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Member>> = [
  { field: "name", headerName: "Member" },
  { field: "email", headerName: "Email" },
  { field: "since", headerName: "Member since" },
];

const MEMBERS: ReadonlyArray<Member> = [
  { id: "1", name: "Ana Cruz", email: "ana@example.com", since: 2019 },
  { id: "2", name: "Ben Reyes", email: "ben@example.com", since: 2023 },
  { id: "3", name: "Carla Lim", email: "carla@example.com", since: 2021 },
  { id: "4", name: "Dan Garcia", email: "dan@example.com", since: 2025 },
];

const MAILING_LIST: CsvExportOptions = {
  fileName: "mailing-list",
  fields: ["name", "email"],
  delimiter: ";",
};

function MemberToolbar() {
  return (
    <Toolbar aria-label="Members">
      <ExportCsvTrigger variant="contained" options={MAILING_LIST}>
        Download the mailing list
      </ExportCsvTrigger>
      <ExportPrintTrigger />
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: MemberToolbar };

export default function ExportButtons() {
  return (
    <DataTable
      label="Members"
      rows={MEMBERS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
