import {
  DataTable,
  type DataTableColumn,
  type RowParams,
} from "@romardoinog/harmos-ui-data-table";

interface Item {
  id: string;
  name: string;
  count: number;
}

interface Shipment {
  id: string;
  city: string;
  items: ReadonlyArray<Item>;
}

const ITEM_COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Item" },
  { field: "count", headerName: "Count", type: "number" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Shipment>> = [
  { field: "id", headerName: "Shipment" },
  { field: "city", headerName: "City" },
  {
    field: "items",
    headerName: "Items",
    type: "number",
    valueGetter: (_, row) => row.items.length,
  },
];

const SHIPMENTS: ReadonlyArray<Shipment> = [
  {
    id: "S-1",
    city: "Davao",
    items: [
      { id: "1", name: "Desk lamp", count: 12 },
      { id: "2", name: "Wall shelf", count: 4 },
    ],
  },
  { id: "S-2", city: "Iloilo", items: [{ id: "1", name: "Rug", count: 9 }] },
  { id: "S-3", city: "Baguio", items: [{ id: "1", name: "Chair", count: 20 }] },
];

const INITIAL_STATE = { detailPanel: { expandedRowIds: ["S-1"] } };

function renderItems({ row }: RowParams<Shipment>) {
  return (
    <div className="p-4">
      <DataTable
        label={`Items of ${row.id}`}
        rows={row.items}
        columns={ITEM_COLUMNS}
        density="compact"
        hideFooter
      />
    </div>
  );
}

export default function TableInside() {
  return (
    <DataTable
      label="Shipments"
      rows={SHIPMENTS}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      getDetailPanelContent={renderItems}
      getDetailPanelHeight={() => "auto"}
      hideFooter
    />
  );
}
