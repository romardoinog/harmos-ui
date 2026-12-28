/** The groups of components, in the order of the menu. */
export const GROUPS = [
  "Inputs",
  "Data display",
  "Feedback",
  "Surfaces",
  "Navigation",
  "Layout",
  "Chat",
  "Utilities",
] as const;

/** The name of a group of components. */
export type GroupName = (typeof GROUPS)[number];

/** The groups of data table pages, in the order of the menu. */
export const DATA_TABLE_GROUPS = [
  "Start",
  "Columns",
  "Rows",
  "Sort, filter and page",
  "Selection",
  "Editing",
  "Grouping and analysis",
  "Server data",
  "Export",
  "Components",
  "Customization",
] as const;

/** The name of a group of data table pages. */
export type DataTableGroupName = (typeof DATA_TABLE_GROUPS)[number];

/** The sections of the data table pages. A section with one group has the name of that group. */
export const DATA_TABLE_SECTIONS: ReadonlyArray<{
  title: string;
  groups: ReadonlyArray<DataTableGroupName>;
}> = [
  { title: "Start", groups: ["Start"] },
  {
    title: "Features",
    groups: [
      "Columns",
      "Rows",
      "Sort, filter and page",
      "Selection",
      "Editing",
      "Grouping and analysis",
      "Server data",
      "Export",
    ],
  },
  { title: "Components", groups: ["Components"] },
  { title: "Customization", groups: ["Customization"] },
];
