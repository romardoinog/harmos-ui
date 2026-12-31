/**
 * What the names of the data table do that have no comment in the code. The first key is the
 * export that has the name. A comment in the code wins over a text here.
 */
export const DATA_TABLE_DESCRIPTIONS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  ActionsCell: {
    api: "The methods of the table. Spread the params of `renderCell` to pass it.",
    field:
      "The `field` of the column. Spread the params of `renderCell` to pass it.",
    id: "The id of the row. Spread the params of `renderCell` to pass it.",
  },
  ColumnMenuItems: {
    field: "The `field` of the column that the items belong to.",
  },
  ClipboardPasteEnd: {
    oldRows: "The changed rows before the paste, by their id.",
    newRows: "The same rows after the paste, by their id.",
    createdRows: "The rows that `createRows` added, by their id.",
  },
  DataTableState: {
    paginationMeta: "What the server knows about the next page.",
    pivotActive: "Whether the table shows the pivot.",
    undoSteps: "The changes that a person can take back.",
    redoSteps: "The changes that a person can repeat.",
  },
  FilterInputProps: {
    column: "The column of the rule.",
    disabled: "Whether the field must not take a value now.",
  },
  TableDomEvent: {
    defaultTablePrevented:
      "Set it to true, and the table skips its own action for this event.",
  },
};
