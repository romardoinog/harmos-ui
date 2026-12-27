import {
  DataTable,
  type DataTableColumn,
  FORMULA_FUNCTIONS,
  type FormulaFunction,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  city: string;
  kilos: number;
  shipping: number | string;
}

/** The price of a parcel: 120 for the first kilo, and 35 for each started kilo after it. */
const SHIPPING: FormulaFunction = {
  functionName: "SHIPPING",
  minArgs: 1,
  maxArgs: 1,
  signature: "SHIPPING(kilos)",
  description: "Returns the price of a parcel.",
  apply([kilos]) {
    if (typeof kilos === "number") {
      return 120 + Math.max(Math.ceil(kilos) - 1, 0) * 35;
    }
    const message = "The weight is not a number.";
    return { kind: "error", code: "#VALUE!", message };
  },
};

const FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  ...FORMULA_FUNCTIONS,
  SHIPPING,
];

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "city", headerName: "City" },
  { field: "kilos", headerName: "Kilos", type: "number", editable: true },
  {
    field: "shipping",
    headerName: "Shipping",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const ORDERS: ReadonlyArray<Order> = [
  { id: "1", city: "Baguio", kilos: 0.8, shipping: "=SHIPPING(kilos)" },
  { id: "2", city: "Cebu City", kilos: 3.2, shipping: "=SHIPPING(kilos)" },
  { id: "3", city: "Davao City", kilos: 6, shipping: "=SHIPPING(kilos) / 2" },
];

export default function OwnFunction() {
  return (
    <DataTable
      label="Parcels"
      rows={ORDERS}
      columns={COLUMNS}
      formulaFunctions={FUNCTIONS}
      hideFooter
    />
  );
}
