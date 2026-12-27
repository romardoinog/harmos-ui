import { useMemo, useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Product {
  id: string;
  name: string;
  /** Without tax. */
  price: number;
}

const TAX = 0.12;

const PRICE = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const PRODUCTS: ReadonlyArray<Product> = [
  { id: "1", name: "Keyboard", price: 2400 },
  { id: "2", name: "Mouse", price: 950 },
  { id: "3", name: "Headphones", price: 3800 },
];

function getColumns(hasTax: boolean): ReadonlyArray<DataTableColumn<Product>> {
  return [
    { field: "name", headerName: "Product" },
    {
      field: "price",
      headerName: hasTax ? "Price with tax" : "Price",
      type: "number",
      valueGetter: (_, row) => (hasTax ? row.price * (1 + TAX) : row.price),
      valueFormatter: (value) => PRICE.format(Number(value)),
    },
  ];
}

export default function FromState() {
  const [hasTax, setHasTax] = useState(false);
  const columns = useMemo(() => getColumns(hasTax), [hasTax]);
  return (
    <>
      <FormControlLabel
        label="Add the tax"
        control={
          <Switch
            checked={hasTax}
            onChange={(_, checked) => setHasTax(checked)}
          />
        }
      />
      <DataTable
        label="Products"
        rows={PRODUCTS}
        columns={columns}
        hideFooter
      />
    </>
  );
}
