import {
  DataTable,
  type DataTableColumn,
  type DataTableLabels,
} from "@romardoinog/harmos-ui-data-table";

interface Ticket {
  id: number;
  seat: string;
  price: number;
}

const FORMAT = new Intl.NumberFormat("de-DE");
const formatNumber = (value: number) => FORMAT.format(value);

const COLUMNS: ReadonlyArray<DataTableColumn<Ticket>> = [
  { field: "seat", headerName: "Seat" },
  {
    field: "price",
    headerName: "Price",
    type: "number",
    valueFormatter: (value) => formatNumber(Number(value)),
  },
];

const TICKETS: ReadonlyArray<Ticket> = Array.from(
  { length: 1200 },
  (_, index) => ({
    id: index + 1,
    seat: `Row ${Math.floor(index / 40) + 1}, seat ${(index % 40) + 1}`,
    price: index < 400 ? 1250 : 890,
  }),
);

const TEXTS: Partial<DataTableLabels> = {
  formatNumber,
  rowsPerPage: "Seats per page",
  displayedRows: ({ from, to, count }) =>
    `${formatNumber(from)} to ${formatNumber(to)} of ${formatNumber(count)}`,
};

export default function Numbers() {
  return (
    <DataTable
      label="Tickets"
      rows={TICKETS}
      columns={COLUMNS}
      localeText={TEXTS}
      pageSizeOptions={[5, 10]}
      initialState={{
        pagination: { paginationModel: { page: 0, pageSize: 5 } },
      }}
    />
  );
}
