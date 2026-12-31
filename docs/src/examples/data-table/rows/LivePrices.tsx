import { useEffect, useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Price {
  id: string;
  crop: string;
  pesos: number;
}

const PESOS = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const COLUMNS: ReadonlyArray<DataTableColumn<Price>> = [
  { field: "crop", headerName: "Crop" },
  {
    field: "pesos",
    headerName: "Price per kilo",
    type: "number",
    valueFormatter: (value) => PESOS.format(Number(value)),
  },
];

const PRICES: ReadonlyArray<Price> = [
  { id: "rice", crop: "Rice", pesos: 48 },
  { id: "corn", crop: "Corn", pesos: 32 },
  { id: "mango", crop: "Mango", pesos: 140 },
  { id: "coffee", crop: "Coffee", pesos: 310 },
];

/** Stands for one message from your server: one crop with its new price. */
function getNextPrice() {
  const index = Math.floor(Math.random() * PRICES.length);
  const { id, pesos } = PRICES[index] ?? { id: "rice", pesos: 48 };
  return { id, pesos: pesos * (0.95 + Math.random() * 0.1) };
}

export default function LivePrices() {
  const apiRef = useDataTableApiRef<Price>();
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    if (!isLive) return undefined;
    const timer = setInterval(() => {
      apiRef.current?.updateRows([getNextPrice()]);
    }, 50);
    return () => clearInterval(timer);
  }, [apiRef, isLive]);

  return (
    <>
      <FormControlLabel
        label="Live prices"
        control={
          <Switch
            checked={isLive}
            onChange={(_, checked) => setIsLive(checked)}
          />
        }
      />
      <DataTable
        label="Prices"
        apiRef={apiRef}
        rows={PRICES}
        columns={COLUMNS}
        throttleRowsMs={500}
        hideFooter
      />
    </>
  );
}
