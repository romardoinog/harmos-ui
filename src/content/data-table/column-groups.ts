import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "column-groups",
  title: "Column groups",
  group: "Columns",
  order: 7,
  summary:
    "A column group puts one group title above several columns. If columns belong together, for example the parts of an address, use a column group. The cards on a narrow screen show no group titles.",
  api: ["DataTable"],
  props: ["columnGroupingModel", "columnGroupHeaderHeight"],
  methods: ["getColumnGroupPath"],
  types: ["ColumnGroup"],
  examples: [
    {
      file: "Basic",
      title: "One title above several columns",
      text: "List the groups in `columnGroupingModel`. Each group has a `groupId`, a `headerName` and the fields of its columns in `children`. A column without a group has an empty space above it.",
    },
    {
      file: "Nested",
      title: "Groups inside of a group",
      text: "A child can also be a group. Each level adds a row of group titles. `columnGroupHeaderHeight` sets the height of these rows in pixels.",
    },
    {
      file: "FreeReordering",
      title: "Move a column out of its group",
      text: "A person can move a column only inside its group. `freeReordering` removes this limit. If another column then comes between two columns of a group, the table shows the group title twice.",
    },
    {
      file: "OwnTitle",
      title: "Your own group title",
      text: "`renderHeaderGroup` returns the content of the group title, here with an icon and the number of shown columns. `description` adds a tooltip, and `headerClassName` adds classes.",
    },
  ],
} satisfies DataTableDoc;
