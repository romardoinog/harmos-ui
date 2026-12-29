import {
  type DataSource,
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  type GetRowsParams,
} from "@romardoinog/harmos-ui-data-table";

interface Shop {
  id: string;
  country: string;
  city: string;
  shop: string | null;
  staff: number | null;
}

/** A shop, or a group of shops that the server made. */
interface ShopRow extends Shop {
  groupKey: string;
  shopCount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<ShopRow>> = [
  { field: "country", headerName: "Country" },
  { field: "city", headerName: "City" },
  { field: "shop", headerName: "Shop", groupable: false },
  { field: "staff", headerName: "Staff", type: "number", groupable: false },
];

const SHOPS: ReadonlyArray<Shop> = [
  { id: "1", country: "Japan", city: "Tokyo", shop: "Ginza", staff: 14 },
  { id: "2", country: "Japan", city: "Tokyo", shop: "Ueno", staff: 9 },
  { id: "3", country: "Japan", city: "Osaka", shop: "Namba", staff: 11 },
  { id: "4", country: "Philippines", city: "Cebu", shop: "Mactan", staff: 6 },
  { id: "5", country: "Philippines", city: "Manila", shop: "Ermita", staff: 8 },
  { id: "6", country: "Philippines", city: "Manila", shop: "Malate", staff: 7 },
];

const KEY_READERS: Readonly<Record<string, (shop: Shop) => string>> = {
  country: (shop) => shop.country,
  city: (shop) => shop.city,
};

function getShopRows({
  groupFields,
  groupKeys,
}: GetRowsParams): ReadonlyArray<ShopRow> {
  const readers = groupFields.map((field) => KEY_READERS[field] ?? null);
  const shops = SHOPS.filter((shop) =>
    groupKeys.every((key, level) => readers[level]?.(shop) === key),
  );
  const readKey = readers[groupKeys.length] ?? null;
  // Below the last group, the rows are the shops.
  if (readKey == null) {
    return shops.map((shop) => ({ ...shop, groupKey: shop.id, shopCount: 0 }));
  }
  const groups = new Map<string, ShopRow>();
  for (const shop of shops) {
    const groupKey = readKey(shop);
    const id = [...groupKeys, groupKey].join("/");
    const shopCount = (groups.get(groupKey)?.shopCount ?? 0) + 1;
    const group = { ...shop, id, shop: null, staff: null };
    groups.set(groupKey, { ...group, groupKey, shopCount });
  }
  return [...groups.values()];
}

/** Stands for your server. */
const SHOP_SOURCE: DataSource<ShopRow> = {
  async getRows(params) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const rows = getShopRows(params);
    return { rows, rowCount: rows.length };
  },
  getGroupKey: (row) => row.groupKey,
  getChildrenCount: (row) => row.shopCount,
};

const BY_COUNTRY_AND_CITY: DataTableInitialState = {
  rowGrouping: { model: ["country", "city"] },
  columns: { columnVisibilityModel: { country: false, city: false } },
};

export default function Groups() {
  return (
    <DataTable
      label="Shops"
      dataSource={SHOP_SOURCE}
      loadingRowCount={2}
      columns={COLUMNS}
      initialState={BY_COUNTRY_AND_CITY}
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
