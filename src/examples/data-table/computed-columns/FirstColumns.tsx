import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Item {
  id: string;
  name: string;
  cost: number;
  price: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Item" },
  { field: "cost", headerName: "Cost", type: "number", editable: true },
  { field: "price", headerName: "Price", type: "number", editable: true },
];

const ITEMS: ReadonlyArray<Item> = [
  { id: "1", name: "Tote bag", cost: 120, price: 350 },
  { id: "2", name: "Mug", cost: 95, price: 220 },
  { id: "3", name: "Poster", cost: 40, price: 180 },
  { id: "4", name: "Sticker set", cost: 12, price: 60 },
];

const INITIAL_STATE = {
  computedColumns: {
    model: [
      {
        field: "profit",
        headerName: "Profit",
        formula: "=price - cost",
        type: "number",
      },
      {
        field: "margin",
        headerName: "Margin",
        formula: "=profit / price",
        type: "number",
        numberFormat: { style: "percent" },
        description: "The part of the price that is profit.",
      },
    ],
  },
} as const;

export default function FirstColumns() {
  return (
    <DataTable
      label="Shop items"
      rows={ITEMS}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      showToolbar
      hideFooter
    />
  );
}
