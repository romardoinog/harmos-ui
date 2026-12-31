import {
  DataTable,
  type DataTableColumn,
  type PivotModel,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  shop: string;
  size: string;
  cups: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "shop", headerName: "Shop" },
  { field: "size", headerName: "Size" },
  { field: "cups", headerName: "Cups", type: "number" },
];

const ORDERS: ReadonlyArray<Order> = [
  { id: "1", shop: "Harbor", size: "Small", cups: 18 },
  { id: "2", shop: "Harbor", size: "Large", cups: 31 },
  { id: "3", shop: "Harbor", size: "Small", cups: 7 },
  { id: "4", shop: "Old Town", size: "Small", cups: 24 },
  { id: "5", shop: "Old Town", size: "Large", cups: 12 },
  { id: "6", shop: "Pine Hill", size: "Large", cups: 9 },
];

const CUPS_BY_SHOP: PivotModel = {
  rows: [{ field: "shop" }],
  columns: [{ field: "size" }],
  values: [{ field: "cups", aggFunc: "sum" }],
};

export default function ShopsAndSizes() {
  return (
    <DataTable
      label="Cups by shop and size"
      rows={ORDERS}
      columns={COLUMNS}
      initialState={{ pivoting: { model: CUPS_BY_SHOP, active: true } }}
      hideFooter
    />
  );
}
