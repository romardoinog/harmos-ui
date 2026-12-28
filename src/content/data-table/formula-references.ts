import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "formula-references",
  title: "Cells in formulas",
  group: "Editing",
  order: 6,
  summary:
    "A formula can read a cell in another row, a range of cells or a whole column. A person can write names such as `B2`, or click the cells.",
  api: ["DataTable"],
  examples: [
    {
      file: "CellNames",
      title: "Names such as B2",
      text: "`formulaA1Notation` shows a letter for each column and a number for each row. Each balance adds the saved amount to the balance above it. If you change January, all balances change too. Cards have no row numbers, so the example sets `layout` to `table`.",
    },
    {
      file: "PickCells",
      title: "Click the cells",
      text: "With `formulaReferencePicking`, a click on a cell writes its name into the open formula. Double-click the empty total. Type `=SUM(`. Drag over the amounts. Type `)`. Press Enter.",
    },
    {
      file: "FixedCell",
      title: "Keep a reference in place",
      text: "A `$` keeps a part of a name when a person copies the formula. Click the first result below the rate. Then drag its handle down. `B2` becomes `B3`, but `$B$1` does not change.",
    },
    {
      file: "WholeColumn",
      title: "A whole column",
      text: "`COLUMN_VALUES` reads all values of a column that match the filter. Type `f` in the filter of `Expense`. Three rows stay, and their shares have a total of 100% again.",
    },
    {
      file: "RowNames",
      title: "Formulas in your data",
      text: "`REF` names a cell by its column and the `id` of its row, so a sort does not change the result. With `formulaA1Notation`, the table also stores a typed `B2` in this form. A pinned row can hold the total.",
    },
  ],
  props: [
    "formulaA1Notation",
    "formulaReferencePicking",
    "showFormulaBar",
    "disableFormulaAutocomplete",
    "cellSelectionFillHandle",
    "pinnedRows",
  ],
  columnOptions: ["allowFormulas"],
  methods: ["toStoredFormula", "toShownFormula", "shiftFormula"],
} satisfies DataTableDoc;
