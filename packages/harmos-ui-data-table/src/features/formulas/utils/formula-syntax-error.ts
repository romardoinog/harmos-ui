import { type FormulaErrorReason } from "../types";

/** Stops the parser. `parseFormula` turns it into the `#ERROR!` of the cell. */
export default class FormulaSyntaxError extends Error {
  reason: FormulaErrorReason;

  constructor(message: string, reason: FormulaErrorReason) {
    super(message);
    this.reason = reason;
  }
}
