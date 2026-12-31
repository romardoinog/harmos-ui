import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Sales {
  id: string;
  product: string;
  january: number;
  february: number;
  march: number;
  april: number;
  may: number;
}

const INITIAL_STATE: DataTableInitialState = {
  pinnedColumns: { start: ["product"], end: ["total"] },
};

const COLUMNS: ReadonlyArray<DataTableColumn<Sales>> = [
  { field: "product", headerName: "Product", width: 160 },
  { field: "january", headerName: "January", type: "number", width: 130 },
  { field: "february", headerName: "February", type: "number", width: 130 },
  { field: "march", headerName: "March", type: "number", width: 130 },
  { field: "april", headerName: "April", type: "number", width: 130 },
  { field: "may", headerName: "May", type: "number", width: 130 },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    width: 120,
    valueGetter: (_, row) =>
      row.january + row.february + row.march + row.april + row.may,
  },
];

const SALES: ReadonlyArray<Sales> = [
  {
    id: "1",
    product: "Coffee",
    january: 320,
    february: 298,
    march: 341,
    april: 367,
    may: 402,
  },
  {
    id: "2",
    product: "Tea",
    january: 120,
    february: 134,
    march: 118,
    april: 96,
    may: 88,
  },
  {
    id: "3",
    product: "Fruit juice",
    january: 75,
    february: 92,
    march: 160,
    april: 214,
    may: 260,
  },
];

export default function BothEdges() {
  return (
    <DataTable
      label="Sales per month"
      rows={SALES}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      hideFooter
    />
  );
}
