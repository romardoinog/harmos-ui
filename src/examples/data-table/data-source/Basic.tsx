import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  type FilterItem,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  status: string;
  total: number;
}

const STATUSES = ["Open", "Paid", "Late"] as const;

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer", filterable: false },
  {
    field: "status",
    headerName: "Status",
    type: "singleSelect",
    valueOptions: STATUSES,
  },
  { field: "total", headerName: "Total", type: "number", filterable: false },
];

const ORDERS: ReadonlyArray<Order> = Array.from({ length: 48 }, (_, index) => ({
  id: String(index + 1),
  customer: `Customer ${index + 1}`,
  status: STATUSES[index % STATUSES.length] ?? "Open",
  total: 250 + ((index * 730) % 9100),
}));

const COMPARATORS: Readonly<Record<string, (a: Order, b: Order) => number>> = {
  customer: (a, b) => Number(a.id) - Number(b.id),
  status: (a, b) => a.status.localeCompare(b.status),
  total: (a, b) => a.total - b.total,
};

/** Every rule is about the status, because the other columns have no filter. */
function passes({ status }: Order, { operator, value = null }: FilterItem) {
  // A person has not picked a value yet.
  if (value == null) return true;
  const isChosen = Array.isArray(value)
    ? value.includes(status)
    : value === status;
  return operator === "not" ? !isChosen : isChosen;
}

function isFound({ customer, status }: Order, words: ReadonlyArray<unknown>) {
  const text = `${customer} ${status}`.toLowerCase();
  return words.every((word) => text.includes(String(word).toLowerCase()));
}

/** Stands for your server. A real one gets these values in the request. */
const ORDER_SOURCE: DataSource<Order> = {
  async getRows({ sortModel: [sortItem = null], filterModel, start, end }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const { items, quickFilterValues = [] } = filterModel;
    const orders = ORDERS.filter(
      (order) =>
        isFound(order, quickFilterValues) &&
        items.every((item) => passes(order, item)),
    );
    const compare = COMPARATORS[sortItem?.field ?? ""] ?? null;
    if (sortItem != null && compare != null) {
      const sign = sortItem.sort === "asc" ? 1 : -1;
      orders.sort((a, b) => compare(a, b) * sign);
    }
    return { rows: orders.slice(start, end + 1), rowCount: orders.length };
  },
};

const PAGE_SIZES = [5, 10];

const SMALL_PAGES: DataTableInitialState = {
  pagination: { paginationModel: { pageSize: 5 } },
};

export default function Basic() {
  return (
    <DataTable
      label="Orders"
      dataSource={ORDER_SOURCE}
      columns={COLUMNS}
      initialState={SMALL_PAGES}
      pageSizeOptions={PAGE_SIZES}
      disableMultipleColumnsFiltering
      showToolbar
    />
  );
}
