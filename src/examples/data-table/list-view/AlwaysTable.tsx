import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Rainfall {
  id: string;
  city: string;
  january: number;
  april: number;
  july: number;
  october: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Rainfall>> = [
  { field: "city", headerName: "City", width: 140 },
  { field: "january", headerName: "January", type: "number", minWidth: 110 },
  { field: "april", headerName: "April", type: "number", minWidth: 110 },
  { field: "july", headerName: "July", type: "number", minWidth: 110 },
  { field: "october", headerName: "October", type: "number", minWidth: 110 },
];

const RAINFALL: ReadonlyArray<Rainfall> = [
  { id: "1", city: "North", january: 20, april: 35, july: 410, october: 190 },
  { id: "2", city: "Centre", january: 95, april: 60, july: 180, october: 200 },
  { id: "3", city: "South", january: 120, april: 140, july: 165, october: 175 },
];

export default function AlwaysTable() {
  return (
    <DataTable
      label="Rain in millimetres"
      rows={RAINFALL}
      columns={COLUMNS}
      layout="table"
      hideFooter
    />
  );
}
