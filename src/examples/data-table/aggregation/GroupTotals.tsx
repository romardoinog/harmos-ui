import { useState } from "react";
import { Stack, ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";
import {
  type AggregationPosition,
  DataTable,
  type DataTableColumn,
  type RowNode,
} from "@romardoinog/harmos-ui-data-table";

interface Sale {
  id: string;
  shop: string;
  product: string;
  sold: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "shop", headerName: "Shop" },
  { field: "product", headerName: "Product" },
  { field: "sold", headerName: "Sold", type: "number" },
];

const SALES: ReadonlyArray<Sale> = [
  { id: "1", shop: "Harbor", product: "Desk lamp", sold: 14 },
  { id: "2", shop: "Harbor", product: "Wall shelf", sold: 9 },
  { id: "3", shop: "Harbor", product: "Wool rug", sold: 3 },
  { id: "4", shop: "Old Town", product: "Desk lamp", sold: 22 },
  { id: "5", shop: "Old Town", product: "Wool rug", sold: 7 },
];

type GetPosition = (node: RowNode | null) => AggregationPosition | null;

/** The node is null for the whole table, which gets no total here. */
const showInGroupRow: GetPosition = (node) => (node == null ? null : "inline");
const showBelowGroup: GetPosition = (node) => (node == null ? null : "footer");

export default function GroupTotals() {
  const [place, setPlace] = useState("inline");
  return (
    <>
      <Stack direction="row">
        <ToggleButtonGroup
          exclusive
          aria-label="Place of the totals"
          value={place}
          onChange={(_event, value) => setPlace(value ?? "inline")}
        >
          <ToggleButton value="inline">In the group row</ToggleButton>
          <ToggleButton value="footer">Below the rows</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <DataTable
        label="Sales by shop"
        rows={SALES}
        columns={COLUMNS}
        getAggregationPosition={
          place === "inline" ? showInGroupRow : showBelowGroup
        }
        defaultGroupingExpansionDepth={-1}
        initialState={{
          rowGrouping: { model: ["shop"] },
          aggregation: { model: { sold: "sum" } },
          columns: { columnVisibilityModel: { shop: false } },
        }}
        hideFooter
      />
    </>
  );
}
