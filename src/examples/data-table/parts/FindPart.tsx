import { useMemo, useState } from "react";
import { Select } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlot,
} from "@romardoinog/harmos-ui-data-table";

interface Plant {
  id: string;
  name: string;
  place: string;
  height: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Plant>> = [
  { field: "name", headerName: "Plant" },
  { field: "place", headerName: "Place" },
  { field: "height", headerName: "Height in cm", type: "number" },
];

const PLANTS: ReadonlyArray<Plant> = [
  { id: "1", name: "Fern", place: "Shade", height: 60 },
  { id: "2", name: "Aloe", place: "Sun", height: 45 },
  { id: "3", name: "Orchid", place: "Window", height: 35 },
];

const NO_PLANTS: ReadonlyArray<Plant> = [];

const PARTS: ReadonlyArray<{ value: DataTableSlot; label: string }> = [
  { value: "root", label: "root: everything" },
  { value: "toolbar", label: "toolbar: the search and the buttons" },
  { value: "frame", label: "frame: the box with the border" },
  { value: "head", label: "head: the block of the column titles" },
  { value: "headCell", label: "headCell: one column title" },
  { value: "body", label: "body: the block of the rows" },
  { value: "row", label: "row: one row" },
  { value: "cell", label: "cell: one cell" },
  { value: "empty", label: "empty: the picture and the text without rows" },
  { value: "footer", label: "footer: the count and the pages" },
];

// The line is on `before`, above the content: the cells have a fill, and they cover an outline of the row around them.
const MARK =
  "relative before:pointer-events-none before:absolute before:inset-0 before:z-1 before:border-2 before:border-dashed before:border-accent";

export default function FindPart() {
  const [part, setPart] = useState<DataTableSlot>("headCell");
  const classes = useMemo(() => ({ [part]: MARK }), [part]);
  return (
    <>
      <Select
        label="Part"
        className="w-full max-w-80"
        options={PARTS}
        value={part}
        onChange={(_, value) => {
          if (value != null) setPart(value);
        }}
      />
      <DataTable
        label="Plants"
        rows={part === "empty" ? NO_PLANTS : PLANTS}
        columns={COLUMNS}
        classes={classes}
        layout="table"
        showToolbar
      />
    </>
  );
}
