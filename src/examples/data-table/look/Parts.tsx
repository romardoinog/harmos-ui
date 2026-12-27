import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface City {
  id: string;
  name: string;
  region: string;
  people: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<City>> = [
  { field: "name", headerName: "City" },
  { field: "region", headerName: "Region" },
  { field: "people", headerName: "People", type: "number" },
];

const CITIES: ReadonlyArray<City> = [
  { id: "1", name: "Baguio", region: "Luzon", people: 366000 },
  { id: "2", name: "Iloilo", region: "Visayas", people: 457000 },
  { id: "3", name: "Cebu", region: "Visayas", people: 964000 },
  { id: "4", name: "Davao", region: "Mindanao", people: 1777000 },
];

const CLASSES = {
  frame:
    "rounded-lg border-2 border-ink [--frame-corner:calc(var(--radius-lg)-2px*var(--corner-scale,1))]",
  head: "bg-panel",
  headCell: "bg-panel font-semibold text-ink",
};

export default function Parts() {
  return (
    <DataTable
      label="Cities"
      rows={CITIES}
      columns={COLUMNS}
      className="max-w-2xl"
      classes={CLASSES}
      layout="table"
      density="compact"
      showCellVerticalBorder
      showColumnVerticalBorder
      hideFooter
    />
  );
}
