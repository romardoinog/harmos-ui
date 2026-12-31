import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  ExportPrintTrigger,
  type PrintExportOptions,
  Toolbar,
} from "@romardoinog/harmos-ui-data-table";

interface Student {
  id: string;
  name: string;
  group: string;
  parentPhone: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Student>> = [
  { field: "name", headerName: "Student" },
  { field: "group", headerName: "Group" },
  { field: "parentPhone", headerName: "Phone of a parent" },
];

const STUDENTS: ReadonlyArray<Student> = [
  { id: "1", name: "Alma Cruz", group: "Red", parentPhone: "0917 555 0111" },
  { id: "2", name: "Bea Santos", group: "Blue", parentPhone: "0917 555 0112" },
  { id: "3", name: "Carlo Reyes", group: "Red", parentPhone: "0917 555 0113" },
  { id: "4", name: "Dina Flores", group: "Blue", parentPhone: "0917 555 0114" },
];

const PRINT_OPTIONS: PrintExportOptions = {
  fileName: "School trip",
  includeCheckboxes: true,
  hideToolbar: true,
  hideFooter: true,
  pageStyle: "@page { size: A4 landscape; margin: 15mm; }",
};

function TripToolbar() {
  return (
    <Toolbar>
      <ExportPrintTrigger options={PRINT_OPTIONS}>
        Print the list
      </ExportPrintTrigger>
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: TripToolbar };

export default function PrintOptions() {
  return (
    <DataTable
      label="Students on the school trip"
      rows={STUDENTS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
