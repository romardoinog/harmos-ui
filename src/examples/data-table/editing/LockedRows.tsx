import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  status: "draft" | "sent";
}

const COLUMNS: ReadonlyArray<DataTableColumn<Invoice>> = [
  { field: "customer", headerName: "Customer", editable: true },
  { field: "amount", headerName: "Amount", type: "number", editable: true },
  { field: "status", headerName: "Status", width: 120 },
];

const INVOICES: ReadonlyArray<Invoice> = [
  { id: "1", customer: "Mango Cafe", amount: 5400, status: "sent" },
  { id: "2", customer: "Luna Books", amount: 1250, status: "draft" },
  { id: "3", customer: "Rosa Flowers", amount: 890, status: "draft" },
  { id: "4", customer: "Harbor Hotel", amount: 21800, status: "sent" },
];

export default function LockedRows() {
  return (
    <DataTable
      label="Invoices"
      rows={INVOICES}
      columns={COLUMNS}
      isCellEditable={({ row }) => row.status === "draft"}
      getCellClassName={({ row }) =>
        row.status === "sent" ? "text-muted" : ""
      }
      hideFooter
    />
  );
}
