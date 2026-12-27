import {
  DataTable,
  type DataTableColumn,
  type DataTableLabels,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  isPaid: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Cliente" },
  { field: "isPaid", headerName: "Pagato", type: "boolean" },
];

const ORDERS: ReadonlyArray<Order> = [
  { id: "1", customer: "Anna Rossi", isPaid: true },
  { id: "2", customer: "Luca Bianchi", isPaid: false },
  { id: "3", customer: "Marta Greco", isPaid: true },
  { id: "4", customer: "Paolo Conti", isPaid: false },
];

const ITALIAN: Partial<DataTableLabels> = {
  search: "Cerca",
  clearSearch: "Cancella la ricerca",
  columns: "Colonne",
  filters: "Filtri",
  export: "Esporta",
  exportCsv: "Scarica come CSV",
  exportExcel: "Scarica come Excel",
  exportPrint: "Stampa",
  density: "Densità",
  densities: { compact: "Bassa", standard: "Normale", comfortable: "Alta" },
  columnMenu: (title) => `Menu della colonna ${title}`,
  sortAscending: "Ordine crescente",
  sortDescending: "Ordine decrescente",
  unsort: "Annulla l'ordine",
  pinToStart: "Blocca all'inizio",
  pinToEnd: "Blocca alla fine",
  unpin: "Sblocca",
  filterColumn: "Filtra",
  hideColumn: "Nascondi la colonna",
  manageColumns: "Gestisci le colonne",
  autosizeColumn: "Adatta la larghezza",
  noRows: "Nessuna riga",
  noResults: "Nessuna riga corrisponde alla ricerca o ai filtri.",
  yes: "sì",
  no: "no",
  rowsPerPage: "Righe per pagina",
  previousPage: "Pagina precedente",
  nextPage: "Pagina successiva",
  displayedRows: ({ from, to, count }) => `${from}–${to} di ${count}`,
};

export default function Language() {
  return (
    <DataTable
      label="Ordini"
      rows={ORDERS}
      columns={COLUMNS}
      localeText={ITALIAN}
      disableRowGrouping
      disableAggregation
      disablePivoting
      disableComputedColumns
      showToolbar
    />
  );
}
