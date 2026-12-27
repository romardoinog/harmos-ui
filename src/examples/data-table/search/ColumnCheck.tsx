import {
  type CellFilter,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Customer {
  id: string;
  name: string;
  phone: string;
  notes: string;
}

const readDigits = (value: unknown) => String(value).replace(/\D/g, "");

/** Finds "0917 555 0142" with "5550142". A word without digits matches no phone number. */
function createPhoneCheck(word: unknown): CellFilter<Customer> | null {
  const digits = readDigits(word);
  if (digits === "") return null;
  return (phone) => readDigits(phone).includes(digits);
}

const COLUMNS: ReadonlyArray<DataTableColumn<Customer>> = [
  { field: "name", headerName: "Customer" },
  {
    field: "phone",
    headerName: "Phone",
    getApplyQuickFilterFn: createPhoneCheck,
  },
  { field: "notes", headerName: "Notes", getApplyQuickFilterFn: () => null },
];

const CUSTOMERS: ReadonlyArray<Customer> = [
  { id: "1", name: "Fe Mercado", phone: "0917 555 0142", notes: "Knows Gil" },
  { id: "2", name: "Gil Robles", phone: "0918 555 0177", notes: "Pays cash" },
  { id: "3", name: "Hana Reyes", phone: "(02) 555 0193", notes: "New" },
  { id: "4", name: "Ivan Cortez", phone: "0920-555-0142", notes: "Moved" },
];

export default function ColumnCheck() {
  return (
    <DataTable
      label="Customers"
      rows={CUSTOMERS}
      columns={COLUMNS}
      showToolbar
      hideFooter
    />
  );
}
