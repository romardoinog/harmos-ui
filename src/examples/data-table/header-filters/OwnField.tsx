import { Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type FilterItem,
} from "@romardoinog/harmos-ui-data-table";

interface Loan {
  id: string;
  book: string;
  reader: string;
  isLate: boolean;
}

const ONLY_LATE: FilterItem = {
  id: "late",
  field: "isLate",
  operator: "is",
  value: true,
};

const COLUMNS: ReadonlyArray<DataTableColumn<Loan>> = [
  { field: "book", headerName: "Book" },
  { field: "reader", headerName: "Reader", renderHeaderFilter: () => null },
  {
    field: "isLate",
    headerName: "Late",
    type: "boolean",
    renderHeaderFilter: ({ api }) => (
      <Switch
        aria-label="Only late books"
        checked={api.getFilterModel().items.includes(ONLY_LATE)}
        onChange={(_, checked) => {
          if (checked) api.upsertFilterItem(ONLY_LATE);
          else api.deleteFilterItem(ONLY_LATE);
        }}
      />
    ),
  },
];

const LOANS: ReadonlyArray<Loan> = [
  { id: "1", book: "Middlemarch", reader: "Ada Villar", isLate: false },
  { id: "2", book: "Moby-Dick", reader: "Bruno Sy", isLate: true },
  { id: "3", book: "Jane Eyre", reader: "Celia Go", isLate: false },
  { id: "4", book: "Little Women", reader: "Dario Pena", isLate: true },
];

export default function OwnField() {
  return (
    <DataTable
      label="Borrowed books"
      rows={LOANS}
      columns={COLUMNS}
      headerFilters
      disableColumnFilter
      hideFooter
    />
  );
}
