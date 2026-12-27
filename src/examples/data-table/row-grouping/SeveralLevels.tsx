import {
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Office {
  id: string;
  region: string;
  city: string;
  name: string;
  desks: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Office>> = [
  { field: "region", headerName: "Region" },
  { field: "city", headerName: "City" },
  { field: "name", headerName: "Office" },
  { field: "desks", headerName: "Desks", type: "number", width: 120 },
];

const GROUP_COLUMN: GroupingColumn<Office> = {
  headerName: "Place",
  leafField: "name",
};

const OFFICES: ReadonlyArray<Office> = [
  { id: "1", region: "Luzon", city: "Manila", name: "Harbor", desks: 80 },
  { id: "2", region: "Luzon", city: "Manila", name: "Old Town", desks: 35 },
  { id: "3", region: "Luzon", city: "Baguio", name: "Pine Hill", desks: 20 },
  { id: "4", region: "Visayas", city: "Cebu", name: "Port Side", desks: 48 },
  { id: "5", region: "Visayas", city: "Cebu", name: "Hilltop", desks: 16 },
  { id: "6", region: "Visayas", city: "Iloilo", name: "River", desks: 24 },
];

export default function SeveralLevels() {
  return (
    <DataTable
      label="Offices by region and city"
      rows={OFFICES}
      columns={COLUMNS}
      groupingColDef={GROUP_COLUMN}
      defaultGroupingExpansionDepth={1}
      initialState={{
        rowGrouping: { model: ["region", "city"] },
        columns: {
          columnVisibilityModel: { region: false, city: false, name: false },
        },
      }}
      hideFooter
    />
  );
}
