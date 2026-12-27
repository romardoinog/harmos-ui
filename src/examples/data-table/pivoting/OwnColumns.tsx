import {
  DataTable,
  type DataTableColumn,
  type PivotColumnOverrides,
  type PivotModel,
} from "@romardoinog/harmos-ui-data-table";

interface Harvest {
  id: string;
  farm: string;
  fruit: string;
  crates: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Harvest>> = [
  { field: "farm", headerName: "Farm" },
  { field: "fruit", headerName: "Fruit" },
  { field: "crates", headerName: "Crates", type: "number" },
];

const HARVESTS: ReadonlyArray<Harvest> = [
  { id: "1", farm: "North field", fruit: "Mango", crates: 40 },
  { id: "2", farm: "North field", fruit: "Papaya", crates: 25 },
  { id: "3", farm: "River side", fruit: "Mango", crates: 18 },
  { id: "4", farm: "River side", fruit: "Papaya", crates: 33 },
  { id: "5", farm: "Hill top", fruit: "Mango", crates: 52 },
];

const CRATES_BY_FARM: PivotModel = {
  rows: [{ field: "farm" }],
  columns: [{ field: "fruit" }],
  values: [{ field: "crates", aggFunc: "sum" }],
};

/** The path has the value of each column field, here the fruit. */
function getColumn(
  _field: string,
  path: ReadonlyArray<string>,
): PivotColumnOverrides {
  const cellClassName = path.includes("Mango") ? "text-accent" : "";
  return { headerName: "Full crates", minWidth: 160, cellClassName };
}

export default function OwnColumns() {
  return (
    <DataTable
      label="Crates by farm"
      rows={HARVESTS}
      columns={COLUMNS}
      pivotingColDef={getColumn}
      initialState={{ pivoting: { model: CRATES_BY_FARM, active: true } }}
      hideFooter
    />
  );
}
