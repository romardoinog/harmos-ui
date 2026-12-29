import {
  type AggregationFunction,
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface SaleRow {
  id: string;
  region: string;
  seller: string | null;
  amount: number | null;
  saleCount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<SaleRow>> = [
  { field: "region", headerName: "Region" },
  { field: "seller", headerName: "Seller" },
  { field: "amount", headerName: "Amount", type: "number" },
];

const SALES: ReadonlyArray<SaleRow> = [
  { id: "1", region: "North", seller: "Lea", amount: 5200, saleCount: 0 },
  { id: "2", region: "North", seller: "Marco", amount: 3100, saleCount: 0 },
  { id: "3", region: "South", seller: "Nina", amount: 7400, saleCount: 0 },
  { id: "4", region: "South", seller: "Oscar", amount: 1900, saleCount: 0 },
  { id: "5", region: "South", seller: "Paula", amount: 2600, saleCount: 0 },
];

function sumUp(
  sales: ReadonlyArray<SaleRow>,
  { id, region }: { id: string; region: string },
): SaleRow {
  let amount = 0;
  for (const sale of sales) amount += sale.amount ?? 0;
  return { id, region, seller: null, amount, saleCount: sales.length };
}

/** Stands for your server, which returns the sums together with the rows. */
const SALE_SOURCE: DataSource<SaleRow> = {
  async getRows({ groupKeys: [openRegion = null] }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (openRegion != null) {
      const rows = SALES.filter(({ region }) => region === openRegion);
      return { rows, rowCount: rows.length };
    }
    const rows = ["North", "South"].map((name) =>
      sumUp(
        SALES.filter(({ region }) => region === name),
        { id: `region-${name}`, region: name },
      ),
    );
    const aggregateRow = sumUp(SALES, { id: "total", region: "" });
    return { rows, rowCount: rows.length, aggregateRow };
  },
  getGroupKey: (row) => row.region,
  getChildrenCount: (row) => row.saleCount,
  getAggregatedValue: (row, field) => (field === "amount" ? row.amount : null),
};

/** The names of the functions that the server knows. */
const SERVER_FUNCTIONS: Readonly<Record<string, AggregationFunction<SaleRow>>> =
  { sum: { label: "Sum", columnTypes: ["number"] } };

const SUM_BY_REGION: DataTableInitialState = {
  rowGrouping: { model: ["region"] },
  aggregation: { model: { amount: "sum" } },
  columns: { columnVisibilityModel: { region: false } },
};

export default function Totals() {
  return (
    <DataTable
      label="Sales by region"
      dataSource={SALE_SOURCE}
      // Two rows, and the row of the sums.
      loadingRowCount={3}
      aggregationFunctions={SERVER_FUNCTIONS}
      columns={COLUMNS}
      initialState={SUM_BY_REGION}
      disableColumnMenu
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
