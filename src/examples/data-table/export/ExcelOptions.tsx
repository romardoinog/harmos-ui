import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  type ExcelExportOptions,
  ExportExcelTrigger,
  Toolbar,
} from "@romardoinog/harmos-ui-data-table";

interface Donation {
  id: string;
  donor: string;
  receivedOn: Date;
  amount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Donation>> = [
  { field: "donor", headerName: "Donor" },
  { field: "receivedOn", headerName: "Received", type: "date" },
  { field: "amount", headerName: "Amount", type: "number" },
];

const DONATIONS: ReadonlyArray<Donation> = [
  {
    id: "1",
    donor: "River Clinic",
    receivedOn: new Date(2026, 2, 4),
    amount: 15000,
  },
  {
    id: "2",
    donor: "Hill School",
    receivedOn: new Date(2026, 2, 19),
    amount: 4200.5,
  },
  {
    id: "3",
    donor: "Santos Bakery",
    receivedOn: new Date(2026, 3, 8),
    amount: 2750,
  },
];

const EXCEL_OPTIONS: ExcelExportOptions = {
  fileName: "donations",
  sheetName: "Spring 2026",
  rowsBefore: [["Donations in spring 2026"], []],
  rowsAfter: [[], ["Thank you for your help."]],
  columnsStyles: {
    donor: { width: 28, isBold: true },
    receivedOn: { width: 14, align: "center" },
    amount: { width: 16, numberFormat: "#,##0.00" },
  },
};

function DonationToolbar() {
  return (
    <Toolbar>
      <ExportExcelTrigger options={EXCEL_OPTIONS} />
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: DonationToolbar };

export default function ExcelOptions() {
  return (
    <DataTable
      label="Donations"
      rows={DONATIONS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
