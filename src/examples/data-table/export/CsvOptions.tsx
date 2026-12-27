import {
  type CsvExportOptions,
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  ExportCsvTrigger,
  Toolbar,
} from "@romardoinog/harmos-ui-data-table";

interface Salary {
  id: string;
  name: string;
  month: string;
  amount: number;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const COLUMNS: ReadonlyArray<DataTableColumn<Salary>> = [
  { field: "name", headerName: "Name" },
  { field: "month", headerName: "Month" },
  {
    field: "amount",
    headerName: "Amount",
    type: "number",
    valueFormatter: (value) => PESOS.format(Number(value)),
  },
];

const SALARIES: ReadonlyArray<Salary> = [
  { id: "1", name: "José Peña", month: "May", amount: 42000 },
  { id: "2", name: "Nina Dizon", month: "May", amount: 38500 },
  { id: "3", name: "Oscar Tan", month: "May", amount: 51250 },
];

const CSV_OPTIONS: CsvExportOptions = {
  fileName: "salaries-may",
  delimiter: ";",
};

const RAW_VALUES = { csvExport: true };

function SalaryToolbar() {
  return (
    <Toolbar>
      <ExportCsvTrigger options={CSV_OPTIONS} />
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: SalaryToolbar };

export default function CsvOptions() {
  return (
    <DataTable
      label="Salaries"
      rows={SALARIES}
      columns={COLUMNS}
      slots={SLOTS}
      ignoreValueFormatterDuringExport={RAW_VALUES}
      showToolbar
      hideFooter
    />
  );
}
