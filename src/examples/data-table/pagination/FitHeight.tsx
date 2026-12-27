import { useState } from "react";
import { Slider } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Seat {
  id: string;
  seat: string;
  price: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Seat>> = [
  { field: "seat", headerName: "Seat" },
  { field: "price", headerName: "Price", type: "number" },
];

const SEATS: ReadonlyArray<Seat> = Array.from({ length: 40 }, (_, index) => ({
  id: String(index + 1),
  seat: `Row ${Math.floor(index / 8) + 1}, seat ${(index % 8) + 1}`,
  price: index < 16 ? 900 : 650,
}));

export default function FitHeight() {
  const [height, setHeight] = useState(360);
  return (
    <>
      <Slider
        label="Height of the table"
        showValue
        min={260}
        max={560}
        step={20}
        value={height}
        onChange={(_, value) => setHeight(value)}
        className="max-w-sm"
      />
      <DataTable
        label="Seats"
        rows={SEATS}
        columns={COLUMNS}
        height={height}
        autoPageSize
      />
    </>
  );
}
