import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface StockItem {
  id: string;
  product: string;
  shelf: string;
  weight: string;
  pieces: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<StockItem>> = [
  { field: "product", headerName: "Product" },
  { field: "shelf", headerName: "Shelf", align: "center" },
  {
    field: "weight",
    headerName: "Weight",
    align: "end",
    headerAlign: "start",
  },
  { field: "pieces", headerName: "Pieces", type: "number" },
];

const STOCK: ReadonlyArray<StockItem> = [
  { id: "1", product: "Coffee beans", shelf: "A4", weight: "1 kg", pieces: 48 },
  { id: "2", product: "Green tea", shelf: "B1", weight: "250 g", pieces: 120 },
  { id: "3", product: "Brown sugar", shelf: "A2", weight: "2 kg", pieces: 35 },
  { id: "4", product: "Oat milk", shelf: "C7", weight: "1.1 kg", pieces: 64 },
];

export default function Alignment() {
  return <DataTable label="Stock" rows={STOCK} columns={COLUMNS} hideFooter />;
}
