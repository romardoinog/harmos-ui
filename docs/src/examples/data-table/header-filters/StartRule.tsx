import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Apartment {
  id: string;
  street: string;
  rooms: number;
  rent: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Apartment>> = [
  { field: "street", headerName: "Street" },
  { field: "rooms", headerName: "Rooms", type: "number" },
  { field: "rent", headerName: "Rent", type: "number" },
];

const APARTMENTS: ReadonlyArray<Apartment> = [
  { id: "1", street: "12 Mabini Street", rooms: 2, rent: 18000 },
  { id: "2", street: "4 Harbour Road", rooms: 3, rent: 32000 },
  { id: "3", street: "81 Garden Avenue", rooms: 1, rent: 12500 },
  { id: "4", street: "9 Station Lane", rooms: 3, rent: 24000 },
  { id: "5", street: "27 Hill Street", rooms: 4, rent: 41000 },
];

const SMALL_RENT: DataTableInitialState = {
  filter: {
    filterModel: {
      items: [
        { id: "rooms", field: "rooms", operator: ">=", value: 2 },
        { id: "rent", field: "rent", operator: "<=", value: 25000 },
      ],
    },
  },
};

export default function StartRule() {
  return (
    <DataTable
      label="Apartments"
      rows={APARTMENTS}
      columns={COLUMNS}
      initialState={SMALL_RENT}
      headerFilters
      hideFooter
    />
  );
}
