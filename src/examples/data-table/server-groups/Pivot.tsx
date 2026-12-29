import {
  type AggregationFunction,
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

/** One line of the pivot, for example `{ region: "North", "Q1|amount": 5200 }`. */
type PivotRow = Readonly<Record<string, string | number>>;

const COLUMNS: ReadonlyArray<DataTableColumn<PivotRow>> = [
  { field: "region", headerName: "Region" },
  { field: "quarter", headerName: "Quarter" },
  { field: "amount", headerName: "Amount", type: "number" },
];

const SALES = [
  { region: "North", quarter: "Q1", amount: 5200 },
  { region: "North", quarter: "Q2", amount: 3100 },
  { region: "South", quarter: "Q1", amount: 7400 },
  { region: "South", quarter: "Q1", amount: 1900 },
  { region: "South", quarter: "Q2", amount: 2600 },
] as const;

/** Adds up the sales of each quarter. The keys are the fields of the pivot columns. */
function createPivotRow(
  region: string,
  sales: Iterable<(typeof SALES)[number]>,
) {
  const row: Record<string, string | number> = { region };
  for (const { quarter, amount } of sales) {
    const field = `${quarter}|amount`;
    row[field] = Number(row[field] ?? 0) + amount;
  }
  return row;
}

/** Stands for your server. A real one reads the fields from the `pivotModel` of the request. */
const PIVOT_SOURCE: DataSource<PivotRow> = {
  async getRows() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const rows = ["North", "South"].map((region) =>
      createPivotRow(
        region,
        SALES.filter((sale) => sale.region === region),
      ),
    );
    return {
      rows,
      rowCount: rows.length,
      pivotColumns: [{ group: "Q1" }, { group: "Q2" }],
      aggregateRow: createPivotRow("", SALES),
    };
  },
};

/** The names of the functions that the server knows. */
const SERVER_FUNCTIONS: Readonly<
  Record<string, AggregationFunction<PivotRow>>
> = { sum: { label: "Sum" } };

const AMOUNT_BY_QUARTER: DataTableInitialState = {
  pivoting: {
    active: true,
    model: {
      rows: [{ field: "region" }],
      columns: [{ field: "quarter" }],
      values: [{ field: "amount", aggFunc: "sum" }],
    },
  },
};

const getRowId = (row: PivotRow) => String(row.region);

const getPivotColumn = (field: string, path: ReadonlyArray<string>) => ({
  field: [...path, field].join("|"),
});

export default function Pivot() {
  return (
    <DataTable
      label="Sales by region and quarter"
      dataSource={PIVOT_SOURCE}
      // Two rows, the row of the sums, and the titles of the quarters, which come with the answer.
      loadingRowCount={4}
      getRowId={getRowId}
      pivotingColDef={getPivotColumn}
      aggregationFunctions={SERVER_FUNCTIONS}
      columns={COLUMNS}
      initialState={AMOUNT_BY_QUARTER}
      disableColumnMenu
      disableColumnSorting
      hideFooter
    />
  );
}
