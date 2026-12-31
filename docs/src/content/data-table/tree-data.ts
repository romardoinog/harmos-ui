import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "tree-data",
  title: "Tree data",
  group: "Grouping and analysis",
  order: 2,
  summary:
    "Tree data shows rows that belong under other rows, to any depth. Use it for folders, for a team with its managers, or for places inside other places.",
  api: ["DataTable"],
  props: [
    "treeData",
    "getTreeDataPath",
    "setTreeDataPath",
    "groupingColDef",
    "defaultGroupingExpansionDepth",
    "isGroupExpandedByDefault",
    "disableChildrenFiltering",
    "disableChildrenSorting",
    "rowReordering",
  ],
  methods: [
    "isRowExpanded",
    "setRowChildrenExpansion",
    "expandAllRows",
    "collapseAllRows",
    "getRowGroupChildren",
    "getRowNode",
    "setRowPosition",
  ],
  types: ["GroupingColumn", "RowNode"],
  examples: [
    {
      file: "Folders",
      title: "A tree from paths",
      text: "Set `treeData`. Return the path of each row from `getTreeDataPath`. The table adds a folder for each step that has no row. Keep the function outside the component, because a new function builds the tree again.",
    },
    {
      file: "Team",
      title: "Parents that are rows",
      text: "If the path of a row ends at a parent, the row becomes that parent. Here, each manager is a row with a role, and the team is below the manager.",
    },
    {
      file: "Icons",
      title: "Change the tree column",
      text: "`groupingColDef` changes the column with the tree. `renderCell` draws the name, and `rowNode.type` says if the row has children. `hideDescendantCount` hides the number of rows.",
    },
    {
      file: "FolderSizes",
      title: "Add up the children",
      text: "Give a column a function in `aggregation` of `initialState`. Each folder then shows the sum of the files below it, and the last row shows the sum of all files.",
    },
    {
      file: "SearchTree",
      title: "Search in a tree",
      text: "If a child matches, the search keeps its parent. With `disableChildrenFiltering`, only the top level counts, and a match shows with all its children. `disableChildrenSorting` does the same for the sort.",
    },
    {
      file: "MoveRows",
      title: "Move a row to another parent",
      text: "Set `rowReordering`. Return the row with its new path from `setTreeDataPath`. To put a page inside another page, drag it by its handle onto that page. Without `setTreeDataPath`, a row moves only among its neighbours.",
    },
  ],
} satisfies DataTableDoc;
