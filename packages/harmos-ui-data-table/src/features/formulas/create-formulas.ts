import { type FeaturePart } from "../../core/feature";
import { type Table } from "../../core/table";
import { type FormulasApi } from "./types";
import { toA1Formula, toStoredFormula } from "./utils/convert-a1-formula";
import createFormulaEngine from "./utils/create-formula-engine";
import getFunctionMap from "./utils/get-function-map";
import selectFormulaDefinitions from "./utils/select-formula-definitions";
import { hasFormulaRows } from "./utils/select-formula-rows";
import { selectFormulaView } from "./utils/select-formula-view";
import shiftFormula from "./utils/shift-formula";

/** Whether the table can have a formula. A table without one does no work for them. */
function hasFormulas(table: Table) {
  const { columns, computedColumns } = table.store.getProps();
  if (computedColumns != null && computedColumns.length > 0) return true;
  if (table.store.getState().computedColumns.length > 0) return true;
  return columns.some((column) => column.allowFormulas === true);
}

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
export default function createFormulas(table: Table): FeaturePart<FormulasApi> {
  const { getProps, subscribe } = table.store;
  const engine = createFormulaEngine(table);
  // Throws here, and not in the first cell, if a function has a name it cannot have.
  getFunctionMap(getProps().formulaFunctions);

  // The subscription lives as long as the store.
  subscribe(() => {
    if (!hasFormulas(table)) return;
    const changedCells = engine.refresh();
    if (changedCells.length > 0) {
      table.events.publish("formulaEvaluated", { changedCells });
    }
  });

  return {
    api: { getFormulaResult: engine.getResult, ...createTextApi(table) },
    selectors: {},
    onPropsChange(previous) {
      const { formulaFunctions } = getProps();
      if (formulaFunctions !== previous.formulaFunctions) {
        getFunctionMap(formulaFunctions);
      }
    },
  };
}
