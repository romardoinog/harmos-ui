import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Visitor {
  id: string;
  name: string;
  host: string;
  badge: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Visitor>> = [
  { field: "name", headerName: "Visitor" },
  { field: "host", headerName: "Host" },
  { field: "badge", headerName: "Badge", disableColumnMenu: true },
];

const VISITORS: ReadonlyArray<Visitor> = [
  { id: "1", name: "Ana Cruz", host: "Dino Garcia", badge: "V-12" },
  { id: "2", name: "Ben Reyes", host: "Ella Ramos", badge: "V-13" },
  { id: "3", name: "Carla Santos", host: "Dino Garcia", badge: "V-14" },
];

export default function ShortMenu() {
  return (
    <DataTable
      label="Visitors"
      rows={VISITORS}
      columns={COLUMNS}
      disableColumnPinning
      disableColumnFilter
      disableRowGrouping
      disableAggregation
      disableComputedColumns
      hideFooter
    />
  );
}
