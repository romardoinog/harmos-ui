import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

const CITIES = {
  Japan: ["Kyoto", "Osaka", "Tokyo"],
  Philippines: ["Baguio", "Cebu City", "Manila"],
  Vietnam: ["Da Nang", "Hanoi", "Hue"],
} as const satisfies Record<string, ReadonlyArray<string>>;

interface Trip {
  id: string;
  traveler: string;
  country: keyof typeof CITIES;
  city: string;
}

const ALL_CITIES: ReadonlyArray<string> = Object.values(CITIES).flat();

const COLUMNS: ReadonlyArray<DataTableColumn<Trip>> = [
  { field: "traveler", headerName: "Traveler" },
  { field: "country", headerName: "Country" },
  {
    field: "city",
    headerName: "City",
    type: "singleSelect",
    editable: true,
    // Without a row, the filter asks for the choices of every row.
    valueOptions: ({ row }) => (row == null ? ALL_CITIES : CITIES[row.country]),
  },
];

const TRIPS: ReadonlyArray<Trip> = [
  { id: "1", traveler: "Grace Ong", country: "Japan", city: "Kyoto" },
  { id: "2", traveler: "Hugo Ramos", country: "Philippines", city: "Manila" },
  { id: "3", traveler: "Iris Tan", country: "Vietnam", city: "Hue" },
];

export default function ChoicesByRow() {
  return <DataTable label="Trips" rows={TRIPS} columns={COLUMNS} hideFooter />;
}
