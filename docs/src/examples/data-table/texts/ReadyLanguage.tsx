import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";
import french from "@romardoinog/harmos-ui-data-table/locales/french";

interface Order {
  id: string;
  customer: string;
  isPaid: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Client" },
  { field: "isPaid", headerName: "Payée", type: "boolean" },
];

const ORDERS: ReadonlyArray<Order> = [
  { id: "1", customer: "Anne Moreau", isPaid: true },
  { id: "2", customer: "Louis Petit", isPaid: false },
  { id: "3", customer: "Marie Laurent", isPaid: true },
  { id: "4", customer: "Paul Girard", isPaid: false },
];

export default function ReadyLanguage() {
  return (
    <DataTable
      label="Commandes"
      rows={ORDERS}
      columns={COLUMNS}
      localeText={french}
      checkboxSelection
      showToolbar
    />
  );
}
