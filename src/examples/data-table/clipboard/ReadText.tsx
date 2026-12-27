import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Repair {
  id: string;
  work: string;
  price: number;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

/** Reads "₱1,250.00" as 1250. A text without a number returns undefined. */
function readPrice(text: string): number | undefined {
  const digits = text.replaceAll(/[^\d.-]/g, "");
  const price = Number(digits);
  return digits === "" || Number.isNaN(price) ? undefined : price;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Repair>> = [
  { field: "work", headerName: "Repair" },
  {
    field: "price",
    headerName: "Price",
    type: "number",
    editable: true,
    valueFormatter: (value) => PESOS.format(Number(value)),
    pastedValueParser: readPrice,
  },
];

const REPAIRS: ReadonlyArray<Repair> = [
  { id: "1", work: "New tyre", price: 900 },
  { id: "2", work: "Brakes", price: 650 },
  { id: "3", work: "Chain", price: 480 },
];

export default function ReadText() {
  return (
    <>
      <Button
        variant="outlined"
        onClick={() => navigator.clipboard.writeText("₱1,250.00\n₱720.50")}
      >
        Copy two prices
      </Button>
      <DataTable
        label="Repairs"
        rows={REPAIRS}
        columns={COLUMNS}
        cellSelection
        hideFooter
      />
    </>
  );
}
