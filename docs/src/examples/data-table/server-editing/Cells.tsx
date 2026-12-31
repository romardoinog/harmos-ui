import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  name: string;
  price: number;
  savedAt: string | null;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "name", headerName: "Product", editable: true },
  { field: "price", headerName: "Price", type: "number", editable: true },
  { field: "savedAt", headerName: "Last change" },
];

let products: ReadonlyArray<Product> = [
  { id: "1", name: "Notebook", price: 95, savedAt: null },
  { id: "2", name: "Pencil", price: 12, savedAt: null },
  { id: "3", name: "Backpack", price: 1450, savedAt: null },
  { id: "4", name: "Ruler", price: 35, savedAt: null },
];

/** Stands for your server. */
const PRODUCT_SOURCE: DataSource<Product> = {
  async getRows() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { rows: products, rowCount: products.length };
  },
  async updateRow({ rowId, updatedRow }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const savedAt = new Date().toLocaleTimeString();
    const savedProduct = { ...updatedRow, savedAt };
    products = products.map((product) =>
      product.id === rowId ? savedProduct : product,
    );
    return savedProduct;
  },
};

export default function Cells() {
  return (
    <DataTable
      label="Products"
      dataSource={PRODUCT_SOURCE}
      loadingRowCount={4}
      columns={COLUMNS}
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
