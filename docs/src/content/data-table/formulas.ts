import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "formulas",
  title: "Formulas",
  group: "Editing",
  order: 5,
  summary:
    "A cell can hold a formula, like in a spreadsheet. The table shows its result and calculates again after each change. If people need their own calculations in some cells, use formulas.",
  api: ["DataTable"],
  examples: [
    {
      file: "InCells",
      title: "A formula in a cell",
      text: "Set `allowFormulas` on a column. A text that starts with `=` is then a formula, and it names the columns by their `field`. If you change a price, the total changes too.",
    },
    {
      file: "Bar",
      title: "The formula bar",
      text: "`showFormulaBar` adds a field above the table. Click a cell in the last column to see its formula. Change the formula there. Then press Enter to save it. A text that the table refuses stays in the bar until you save another value in the cell or press Escape.",
    },
    {
      file: "Functions",
      title: "Built-in functions",
      text: "A formula can call functions such as `IF`, `ROUND` and `CONCAT`. Type `=` and a letter in a cell of the last two columns. A list shows the functions and fields that match.",
    },
    {
      file: "OwnFunction",
      title: "Your own function",
      text: "`formulaFunctions` replaces the built-in functions. To keep them, add `FORMULA_FUNCTIONS` to your list. The list of suggestions shows your `description`.",
    },
    {
      file: "Errors",
      title: "Errors",
      text: "A formula with an error shows a short code. To read the reason, move the pointer to the code. If you set the number of people in the first row to 4, its error disappears.",
    },
  ],
  props: [
    "showFormulaBar",
    "formulaFunctions",
    "disableFormulas",
    "disableFormulaAutocomplete",
    "formulaA1Notation",
    "formulaReferencePicking",
  ],
  columnOptions: ["allowFormulas", "editable"],
  methods: ["getFormulaResult"],
  types: [
    "FormulaFunction",
    "FormulaContext",
    "FormulaArgument",
    "FormulaScalar",
    "FormulaRange",
    "FormulaError",
    "FormulaErrorCode",
    "FormulaErrorReason",
    "FormulaResult",
  ],
} satisfies DataTableDoc;
