import { Button, Empty } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  useDataTable,
} from "@romardoinog/harmos-ui-data-table";

import { PackageOpen } from "lucide-react";

interface Product {
  id: string;
  name: string;
  price: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "name", headerName: "Product" },
  { field: "price", headerName: "Price", type: "number" },
];

const NO_PRODUCTS: ReadonlyArray<Product> = [];

const FIRST_PRODUCTS: ReadonlyArray<Product> = [
  { id: "1", name: "Desk lamp", price: 890 },
];

function NoProducts() {
  const api = useDataTable<Product>();
  return (
    <Empty
      icon={<PackageOpen />}
      title="Your shop has no products"
      description="Add the first one to start selling."
    >
      <Button variant="contained" onClick={() => api.setRows(FIRST_PRODUCTS)}>
        Add a product
      </Button>
    </Empty>
  );
}

const SLOTS: DataTableSlots = { noRowsOverlay: NoProducts };

export default function EmptyTable() {
  return (
    <DataTable
      label="Products"
      rows={NO_PRODUCTS}
      columns={COLUMNS}
      slots={SLOTS}
      hideFooter
    />
  );
}
