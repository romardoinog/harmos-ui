import { type FormulaCell } from "./formula-graph";

/** Thrown to leave a formula in the middle, because something else must be computed first. */
export default class FormulaPause {
  /** The cells to compute first. Null if the formula needs the order of the shown rows. */
  readonly cells: ReadonlyArray<FormulaCell> | null;

  constructor(cells: ReadonlyArray<FormulaCell> | null) {
    this.cells = cells;
  }
}
