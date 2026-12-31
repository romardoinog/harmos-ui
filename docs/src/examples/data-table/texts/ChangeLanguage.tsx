import {
  DataTable,
  type DataTableColumn,
  type DataTableLabels,
} from "@romardoinog/harmos-ui-data-table";
import spanish from "@romardoinog/harmos-ui-data-table/locales/spanish";

interface Client {
  id: string;
  name: string;
  city: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Client>> = [
  { field: "name", headerName: "Nombre" },
  { field: "city", headerName: "Ciudad" },
];

const CLIENTS: ReadonlyArray<Client> = [
  { id: "1", name: "Ana Torres", city: "Madrid" },
  { id: "2", name: "Bruno Díaz", city: "Lima" },
  { id: "3", name: "Clara Vega", city: "Bogotá" },
];

const TEXTS: DataTableLabels = {
  ...spanish,
  search: "Buscar un cliente",
  noResults: "Ningún cliente coincide con la búsqueda.",
  totalRows: (count) => (count === 1 ? "1 cliente" : `${count} clientes`),
};

export default function ChangeLanguage() {
  return (
    <DataTable
      label="Clientes"
      rows={CLIENTS}
      columns={COLUMNS}
      localeText={TEXTS}
      pagination={false}
      showToolbar
    />
  );
}
