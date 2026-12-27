import {
  DataTable,
  type DataTableColumn,
  type RowPlaceParams,
} from "@romardoinog/harmos-ui-data-table";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  daysLate: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Invoice>> = [
  { field: "number", headerName: "Invoice" },
  { field: "customer", headerName: "Customer" },
  { field: "daysLate", headerName: "Days late", type: "number" },
];

const INVOICES: ReadonlyArray<Invoice> = [
  { id: "1", number: "2026-014", customer: "Ana Cruz", daysLate: 0 },
  { id: "2", number: "2026-015", customer: "Ben Reyes", daysLate: 41 },
  { id: "3", number: "2026-016", customer: "Carla Lim", daysLate: 6 },
  { id: "4", number: "2026-017", customer: "Dan Garcia", daysLate: 0 },
  { id: "5", number: "2026-018", customer: "Ella Ramos", daysLate: 33 },
];

const RED =
  "[--row-bg:color-mix(in_srgb,var(--color-stop)_12%,var(--color-card))]";
const YELLOW =
  "[--row-bg:color-mix(in_srgb,var(--color-review)_12%,var(--color-card))]";

function getRowClassName({ row }: RowPlaceParams<Invoice>): string {
  if (row.daysLate > 30) return RED;
  return row.daysLate > 0 ? YELLOW : "";
}

export default function Rows() {
  return (
    <DataTable
      label="Invoices"
      rows={INVOICES}
      columns={COLUMNS}
      getRowClassName={getRowClassName}
      hideFooter
    />
  );
}
