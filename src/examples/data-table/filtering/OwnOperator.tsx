import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  type FilterOperator,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  name: string;
  quantity: number;
  minimum: number;
}

/** They compare two columns of the row, so a person types no value. */
const STOCK_OPERATORS: ReadonlyArray<FilterOperator<Product>> = [
  {
    value: "belowMinimum",
    label: "is below the minimum",
    requiresFilterValue: false,
    getApplyFilterFn: () => (_value, row) => row.quantity < row.minimum,
  },
  {
    value: "enough",
    label: "is enough",
    requiresFilterValue: false,
    getApplyFilterFn: () => (_value, row) => row.quantity >= row.minimum,
  },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "name", headerName: "Product" },
  {
    field: "quantity",
    headerName: "Quantity",
    type: "number",
    filterOperators: STOCK_OPERATORS,
  },
  {
    field: "minimum",
    headerName: "Minimum",
    type: "number",
    filterable: false,
  },
];

const PRODUCTS: ReadonlyArray<Product> = [
  { id: "1", name: "Rice, 5 kg", quantity: 14, minimum: 20 },
  { id: "2", name: "Coffee", quantity: 52, minimum: 30 },
  { id: "3", name: "Olive oil", quantity: 6, minimum: 10 },
  { id: "4", name: "Salt", quantity: 80, minimum: 15 },
  { id: "5", name: "Honey", quantity: 9, minimum: 9 },
];

const TO_ORDER: DataTableInitialState = {
  filter: {
    filterModel: {
      items: [{ id: 1, field: "quantity", operator: "belowMinimum" }],
    },
  },
};

export default function OwnOperator() {
  return (
    <DataTable
      label="Products in the shop"
      rows={PRODUCTS}
      columns={COLUMNS}
      initialState={TO_ORDER}
      showToolbar
      hideFooter
    />
  );
}
