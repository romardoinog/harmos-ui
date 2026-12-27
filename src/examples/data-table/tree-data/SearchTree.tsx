import { useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Place {
  id: string;
  name: string;
  parents: ReadonlyArray<string>;
  kind: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Place>> = [
  { field: "name", headerName: "Name" },
  { field: "kind", headerName: "Kind" },
];

const TREE_COLUMN: GroupingColumn<Place> = { headerName: "Map" };

const PLACES: ReadonlyArray<Place> = [
  { id: "1", name: "North hall", parents: [], kind: "Hall" },
  { id: "2", name: "Shelf A", parents: ["North hall"], kind: "Shelf" },
  { id: "3", name: "Shelf B", parents: ["North hall"], kind: "Shelf" },
  { id: "4", name: "South hall", parents: [], kind: "Hall" },
  { id: "5", name: "Shelf C", parents: ["South hall"], kind: "Shelf" },
  { id: "6", name: "Cold room", parents: ["South hall"], kind: "Room" },
];

const getPath = ({ parents, name }: Place) => [...parents, name];

export default function SearchTree() {
  const [isTopOnly, setIsTopOnly] = useState(false);
  return (
    <>
      <FormControlLabel
        label="Search only the halls"
        control={
          <Switch
            checked={isTopOnly}
            onChange={(_event, checked) => setIsTopOnly(checked)}
          />
        }
      />
      <DataTable
        label="Places in the warehouse"
        rows={PLACES}
        columns={COLUMNS}
        treeData
        getTreeDataPath={getPath}
        groupingColDef={TREE_COLUMN}
        defaultGroupingExpansionDepth={-1}
        disableChildrenFiltering={isTopOnly}
        showToolbar
        hideFooter
      />
    </>
  );
}
