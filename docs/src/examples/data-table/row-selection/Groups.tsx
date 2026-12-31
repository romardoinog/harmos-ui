import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Player {
  id: string;
  name: string;
  team: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Player>> = [
  { field: "name", headerName: "Player" },
  { field: "team", headerName: "Team" },
];

const PLAYERS: ReadonlyArray<Player> = [
  { id: "1", name: "Ana", team: "Blue" },
  { id: "2", name: "Ben", team: "Blue" },
  { id: "3", name: "Carla", team: "Red" },
  { id: "4", name: "Dan", team: "Red" },
  { id: "5", name: "Ella", team: "Red" },
];

export default function Groups() {
  return (
    <DataTable
      label="Players"
      rows={PLAYERS}
      columns={COLUMNS}
      initialState={{
        rowGrouping: { model: ["team"] },
        columns: { columnVisibilityModel: { team: false } },
      }}
      defaultGroupingExpansionDepth={-1}
      checkboxSelection
      hideFooter
    />
  );
}
