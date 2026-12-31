import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Invoice {
  id: string;
  customer: string;
  due: Date;
  amount: number;
}

const MONTH = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

const COLUMNS: ReadonlyArray<DataTableColumn<Invoice>> = [
  { field: "customer", headerName: "Customer" },
  {
    field: "due",
    headerName: "Due",
    type: "date",
    groupingValueGetter: (_value, invoice) => MONTH.format(invoice.due),
  },
  { field: "amount", headerName: "Amount", type: "number" },
];

const INVOICES: ReadonlyArray<Invoice> = [
  { id: "1", customer: "Ana Cruz", due: new Date(2026, 0, 12), amount: 4200 },
  { id: "2", customer: "Ben Reyes", due: new Date(2026, 0, 28), amount: 950 },
  { id: "3", customer: "Carla Lim", due: new Date(2026, 1, 3), amount: 12400 },
  { id: "4", customer: "Dan Garcia", due: new Date(2026, 1, 17), amount: 310 },
  { id: "5", customer: "Ella Ramos", due: new Date(2026, 2, 9), amount: 7650 },
];

export default function OwnGroups() {
  return (
    <DataTable
      label="Invoices by month"
      rows={INVOICES}
      columns={COLUMNS}
      defaultGroupingExpansionDepth={-1}
      initialState={{ rowGrouping: { model: ["due"] } }}
      hideFooter
    />
  );
}
