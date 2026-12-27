import { useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Donation {
  id: string;
  donor: string;
  project: string;
  amount: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Donation>> = [
  { field: "donor", headerName: "Donor" },
  { field: "project", headerName: "Project" },
  { field: "amount", headerName: "Amount", type: "number" },
];

const DONATIONS: ReadonlyArray<Donation> = [
  { id: "1", donor: "Ana Cruz", project: "Library", amount: 500 },
  { id: "2", donor: "Ben Reyes", project: "Garden", amount: 1200 },
  { id: "3", donor: "Carla Lim", project: "Library", amount: 300 },
  { id: "4", donor: "Dan Garcia", project: "Garden", amount: 750 },
  { id: "5", donor: "Ella Ramos", project: "Library", amount: 2000 },
];

export default function AllRows() {
  const [countsAll, setCountsAll] = useState(false);
  return (
    <>
      <FormControlLabel
        label="Count the hidden rows too"
        control={
          <Switch
            checked={countsAll}
            onChange={(_event, checked) => setCountsAll(checked)}
          />
        }
      />
      <DataTable
        label="Donations"
        rows={DONATIONS}
        columns={COLUMNS}
        aggregationRowsScope={countsAll ? "all" : "filtered"}
        initialState={{
          aggregation: { model: { amount: "sum" } },
          filter: {
            filterModel: { items: [], quickFilterValues: ["Library"] },
          },
        }}
        showToolbar
        hideFooter
      />
    </>
  );
}
