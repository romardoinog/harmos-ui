import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Part {
  id: string;
  code: string;
  price: number | null;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

/** Reads a price with its signs, for example `"₱1,250.50"` → `1250.5`. */
function readPrice(value: unknown): number | null {
  const text = String(value ?? "").replace(/[₱,\s]/g, "");
  const price = Number(text);
  return text === "" || Number.isNaN(price) ? null : price;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Part>> = [
  {
    field: "code",
    headerName: "Code",
    editable: true,
    valueParser: (value) => String(value).trim().toUpperCase(),
  },
  {
    field: "price",
    headerName: "Price",
    type: "number",
    editable: true,
    valueParser: readPrice,
    valueFormatter: (value) =>
      typeof value === "number" ? PESOS.format(value) : "",
  },
];

const PARTS: ReadonlyArray<Part> = [
  { id: "1", code: "BRK-20", price: 1250.5 },
  { id: "2", code: "CHN-08", price: 640 },
  { id: "3", code: "TYR-26", price: 890 },
];

export default function ParsedText() {
  return <DataTable label="Parts" rows={PARTS} columns={COLUMNS} hideFooter />;
}
