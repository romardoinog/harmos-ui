import { type Table } from "../../core/table";
import getComputedColumnIssues from "../computed-columns/utils/get-computed-column-issues";
import { type FormulasApi } from "./types";
import { toA1Formula, toStoredFormula } from "./utils/convert-a1-formula";
import createFormulaEngine from "./utils/create-formula-engine";
import selectFormulaDefinitions from "./utils/select-formula-definitions";
import { hasFormulaRows } from "./utils/select-formula-rows";
import { selectFormulaView } from "./utils/select-formula-view";
import shiftFormula from "./utils/shift-formula";

/*
 * The code that computes formulas. `loadFormulaRuntime` loads this file with `import()`, so a table
 * without formulas does not bring the parser, the functions and the engine.
 */

/** What the loaded code gives one table. */
export interface FormulaRuntime {
  api: FormulasApi;
  /** Runs the formulas that a change made old, and tells the app which cells got another value. */
  refresh: () => void;
}

// The titles of the computed columns show what is wrong with a formula. A selector cannot wait for
// a promise, so it reads the check from the loaded code.
export { getComputedColumnIssues };

/** Creates the methods that rewrite the text of a formula, by the order that the table shows. */
function createTextApi(
  table: Table,
): Pick<FormulasApi, "toStoredFormula" | "toShownFormula" | "shiftFormula"> {
  const hasAddresses = () =>
    hasFormulaRows(table) && selectFormulaDefinitions(table).isA1;

  return {
    toStoredFormula(source, cell) {
      if (!hasAddresses()) return source;
      return toStoredFormula(source, { view: selectFormulaView(table), cell });
    },
    toShownFormula(source, cell) {
      if (!hasAddresses()) return source;
      return toA1Formula(source, { view: selectFormulaView(table), cell });
    },
    shiftFormula(source, from, to) {
      if (!hasFormulaRows(table)) return source;
      const { isA1 } = selectFormulaDefinitions(table);
      const view = selectFormulaView(table);
      return shiftFormula(source, { from, to, view, isA1 });
    },
  };
}

/** Creates the formulas of a table: each result, and the event after some of them changed. */
export default function createFormulaRuntime(table: Table): FormulaRuntime {
  const engine = createFormulaEngine(table);

  return {
    api: { getFormulaResult: engine.getResult, ...createTextApi(table) },
    refresh() {
      const changedCells = engine.refresh();
      if (changedCells.length > 0) {
        table.events.publish("formulaEvaluated", { changedCells });
      }
    },
  };
}
