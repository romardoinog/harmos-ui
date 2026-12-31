import { Button } from "@romardoinog/harmos-ui";
import {
  type ClipboardPasteOptions,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  name: string;
  count: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Product>> = [
  { field: "name", headerName: "Product", editable: true },
  { field: "count", headerName: "Count", type: "number", editable: true },
];

const PRODUCTS: ReadonlyArray<Product> = [
  { id: "1", name: "Pencil", count: 120 },
  { id: "2", name: "Notebook", count: 45 },
];

const SAMPLE = "Ruler\t30\nEraser\t80\nMarker\t25";

const PASTE_OPTIONS: ClipboardPasteOptions<Product> = {
  createRows: ({ count }) =>
    Array.from({ length: count }, () => ({
      id: crypto.randomUUID(),
      name: "",
      count: 0,
    })),
};

export default function NewRows() {
  return (
    <>
      <Button
        variant="outlined"
        onClick={() => navigator.clipboard.writeText(SAMPLE)}
      >
        Copy three products
      </Button>
      <DataTable
        label="Products"
        rows={PRODUCTS}
        columns={COLUMNS}
        cellSelection
        clipboardPasteOptions={PASTE_OPTIONS}
        hideFooter
      />
    </>
  );
}
