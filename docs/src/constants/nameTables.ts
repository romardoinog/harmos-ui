/** The tables with the names of a data table page, in the order of the page. */
export const NAME_TABLES = [
  {
    /** The field of `DataTableDoc` with the names. */
    kind: "props",
    id: "api-props",
    title: "Props of DataTable",
    description: "",
    /** The export that has the names. */
    owner: "DataTable",
    /** What the search says about one name. */
    label: "Prop of DataTable",
  },
  {
    kind: "columnOptions",
    id: "api-column-options",
    title: "Column options",
    description: "Set them on a column in `columns`.",
    owner: "DataTableColumn",
    label: "Column option",
  },
  {
    kind: "methods",
    id: "api-methods",
    title: "Methods of apiRef",
    description:
      "Create the ref with `useDataTableApiRef` and give it to the prop `apiRef`. Then call a method of `apiRef.current` in an event handler or in an effect.",
    owner: "DataTableApi",
    label: "Method of apiRef",
  },
] as const;

/** The kinds of names that a data table page lists. */
export type NameKind = (typeof NAME_TABLES)[number]["kind"];
