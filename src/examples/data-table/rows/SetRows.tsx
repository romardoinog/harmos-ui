import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Delivery {
  id: string;
  address: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Delivery>> = [
  { field: "address", headerName: "Address" },
  { field: "minutes", headerName: "Minutes left", type: "number" },
];

const DELIVERIES: ReadonlyArray<Delivery> = [
  { id: "1", address: "12 Mabini Street", minutes: 25 },
  { id: "2", address: "48 Rizal Avenue", minutes: 40 },
  { id: "3", address: "7 Luna Road", minutes: 55 },
];

/** Stands for the request to your server. */
async function loadDeliveries(): Promise<ReadonlyArray<Delivery>> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return DELIVERIES.map((delivery) => ({
    ...delivery,
    minutes: Math.ceil(Math.random() * 60),
  }));
}

export default function SetRows() {
  const apiRef = useDataTableApiRef<Delivery>();
  const [isLoading, setIsLoading] = useState(false);

  async function reload() {
    setIsLoading(true);
    apiRef.current?.setLoading(true);
    const deliveries = await loadDeliveries();
    apiRef.current?.setRows(deliveries);
    apiRef.current?.setLoading(false);
    setIsLoading(false);
  }

  return (
    <>
      <Button
        variant="contained"
        loading={isLoading}
        // `loading` turns the button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={reload}
      >
        Load again
      </Button>
      <DataTable
        label="Deliveries"
        apiRef={apiRef}
        rows={DELIVERIES}
        columns={COLUMNS}
        hideFooter
      />
    </>
  );
}
