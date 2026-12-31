import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Guest {
  id: string;
  name: string;
  country: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Guest>> = [
  { field: "name", headerName: "Guest" },
  { field: "country", headerName: "Country" },
];

const GUESTS: ReadonlyArray<Guest> = [
  { id: "1", name: "José Peña", country: "Spain" },
  { id: "2", name: "Zoë Müller", country: "Germany" },
  { id: "3", name: "Jose Ramos", country: "Philippines" },
  { id: "4", name: "Chloé Martin", country: "France" },
];

const FIND_JOSE: DataTableInitialState = {
  filter: { filterModel: { items: [], quickFilterValues: ["jose"] } },
};

export default function Names() {
  return (
    <DataTable
      label="Hotel guests"
      rows={GUESTS}
      columns={COLUMNS}
      initialState={FIND_JOSE}
      ignoreDiacritics
      showToolbar
      hideFooter
    />
  );
}
