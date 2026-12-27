import { useState } from "react";
import { Typography } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableState,
} from "@romardoinog/harmos-ui-data-table";

interface Tool {
  id: string;
  name: string;
  shelf: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Tool>> = [
  { field: "name", headerName: "Tool" },
  { field: "shelf", headerName: "Shelf" },
];

const TOOLS: ReadonlyArray<Tool> = [
  { id: "1", name: "Hammer", shelf: "A" },
  { id: "2", name: "Saw", shelf: "C" },
  { id: "3", name: "Drill", shelf: "A" },
  { id: "4", name: "Ladder", shelf: "D" },
  { id: "5", name: "Paint brush", shelf: "B" },
];

export default function WatchState() {
  const [summary, setSummary] = useState("Use the table to change its state.");

  function showSummary({
    density,
    sortModel,
    filterModel,
    openPanel,
  }: DataTableState) {
    const words = filterModel.quickFilterValues ?? [];
    setSummary(
      [
        `Density: ${density}`,
        `sorted columns: ${sortModel.length}`,
        `search words: ${words.length}`,
        `open panel: ${openPanel ?? "none"}`,
      ].join(", "),
    );
  }

  return (
    <>
      <DataTable
        label="Tools"
        rows={TOOLS}
        columns={COLUMNS}
        onStateChange={showSummary}
        showToolbar
        hideFooter
      />
      <Typography variant="body2" color="muted">
        {summary}
      </Typography>
    </>
  );
}
