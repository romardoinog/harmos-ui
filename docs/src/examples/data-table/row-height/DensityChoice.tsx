import { useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type Density,
} from "@romardoinog/harmos-ui-data-table";

interface Part {
  id: string;
  name: string;
  shelf: string;
  count: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Part>> = [
  { field: "name", headerName: "Part" },
  { field: "shelf", headerName: "Shelf" },
  { field: "count", headerName: "Count", type: "number" },
];

const PARTS: ReadonlyArray<Part> = [
  { id: "1", name: "Hinge", shelf: "A1", count: 240 },
  { id: "2", name: "Bolt, 6 mm", shelf: "A2", count: 1800 },
  { id: "3", name: "Bolt, 8 mm", shelf: "A2", count: 950 },
  { id: "4", name: "Handle", shelf: "B4", count: 75 },
  { id: "5", name: "Drawer rail", shelf: "C1", count: 130 },
];

export default function DensityChoice() {
  const [density, setDensity] = useState<Density>("compact");
  return (
    <>
      <DataTable
        label="Parts"
        rows={PARTS}
        columns={COLUMNS}
        showToolbar
        density={density}
        onDensityChange={setDensity}
        hideFooter
      />
      <p className="text-sm text-muted">Density: {density}</p>
    </>
  );
}
