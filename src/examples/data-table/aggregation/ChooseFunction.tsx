import { useState } from "react";
import { Typography } from "@romardoinog/harmos-ui";
import {
  type AggregationModel,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Delivery {
  id: string;
  city: string;
  parcels: number;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Delivery>> = [
  { field: "city", headerName: "City", aggregable: false },
  { field: "parcels", headerName: "Parcels", type: "number" },
  {
    field: "minutes",
    headerName: "Minutes",
    type: "number",
    availableAggregationFunctions: ["avg", "min", "max"],
  },
];

const DELIVERIES: ReadonlyArray<Delivery> = [
  { id: "1", city: "Manila", parcels: 24, minutes: 95 },
  { id: "2", city: "Cebu", parcels: 11, minutes: 60 },
  { id: "3", city: "Davao", parcels: 8, minutes: 45 },
  { id: "4", city: "Iloilo", parcels: 15, minutes: 80 },
];

export default function ChooseFunction() {
  const [model, setModel] = useState<AggregationModel>({ minutes: "avg" });
  const texts = Object.entries(model).map(
    ([field, functionName]) => `${field}: ${functionName}`,
  );
  return (
    <>
      <DataTable
        label="Deliveries"
        rows={DELIVERIES}
        columns={COLUMNS}
        aggregationModel={model}
        onAggregationModelChange={setModel}
        hideFooter
      />
      <Typography variant="body2" color="muted">
        {texts.length === 0 ? "No function" : texts.join(", ")}
      </Typography>
    </>
  );
}
