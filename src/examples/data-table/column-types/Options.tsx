import {
  DataTable,
  type DataTableColumn,
  type ValueOption,
} from "@romardoinog/harmos-ui-data-table";

interface Guide {
  id: string;
  name: string;
  region: "LUZ" | "VIS" | "MIN";
  languages: ReadonlyArray<string>;
}

const REGIONS: ReadonlyArray<ValueOption> = [
  { value: "LUZ", label: "Luzon" },
  { value: "VIS", label: "Visayas" },
  { value: "MIN", label: "Mindanao" },
];

const LANGUAGES: ReadonlyArray<ValueOption> = [
  "English",
  "Filipino",
  "Japanese",
  "Korean",
  "Spanish",
];

const COLUMNS: ReadonlyArray<DataTableColumn<Guide>> = [
  { field: "name", headerName: "Guide", width: 160 },
  {
    field: "region",
    headerName: "Region",
    type: "singleSelect",
    valueOptions: REGIONS,
    width: 140,
  },
  {
    field: "languages",
    headerName: "Languages",
    type: "multiSelect",
    valueOptions: LANGUAGES,
  },
];

const GUIDES: ReadonlyArray<Guide> = [
  {
    id: "1",
    name: "Ana Cruz",
    region: "VIS",
    languages: ["English", "Filipino", "Japanese", "Korean", "Spanish"],
  },
  {
    id: "2",
    name: "Ben Reyes",
    region: "LUZ",
    languages: ["English", "Filipino"],
  },
  {
    id: "3",
    name: "Carla Santos",
    region: "MIN",
    languages: ["Filipino", "Spanish"],
  },
];

export default function Options() {
  return (
    <DataTable label="Guides" rows={GUIDES} columns={COLUMNS} hideFooter />
  );
}
