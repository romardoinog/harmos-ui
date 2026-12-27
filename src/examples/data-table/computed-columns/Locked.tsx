import { Chip } from "@romardoinog/harmos-ui";
import {
  type ComputedColumn,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Stock {
  id: string;
  product: string;
  units: number;
  minimum: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Stock>> = [
  { field: "product", headerName: "Product" },
  { field: "units", headerName: "Units", type: "number", editable: true },
  { field: "minimum", headerName: "Minimum", type: "number", editable: true },
];

const STOCK: ReadonlyArray<Stock> = [
  { id: "1", product: "Rice, 5 kg", units: 34, minimum: 20 },
  { id: "2", product: "Cooking oil", units: 6, minimum: 15 },
  { id: "3", product: "Brown sugar", units: 18, minimum: 18 },
];

const INITIAL_STATE = {
  computedColumns: {
    model: [
      {
        field: "advice",
        headerName: "Advice",
        formula: '=IF(units < minimum, "Order", "Enough")',
        type: "string",
        editable: false,
      },
    ],
  },
} as const;

function getColumnLook({
  field,
}: ComputedColumn): Partial<DataTableColumn<Stock>> {
  if (field !== "advice") return {};
  return {
    width: 130,
    renderCell: ({ value }) => (
      <Chip
        size="small"
        label={String(value)}
        color={value === "Order" ? "warning" : "success"}
      />
    ),
  };
}

export default function Locked() {
  return (
    <DataTable
      label="Stock"
      rows={STOCK}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      computedColDef={getColumnLook}
      hideFooter
    />
  );
}
