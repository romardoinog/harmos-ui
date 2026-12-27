import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type DataTableProps } from "../../types/props";
import { type ComputedColumnsModel } from "../computed-columns/types";
import { type FormulaRuntime } from "./create-formula-runtime";
import {
  type FormulaFunction,
  type FormulasApi,
  type FormulasState,
} from "./types";
import checkFunctionNames from "./utils/check-function-names";
import loadFormulaRuntime, {
  getFormulaRuntime,
} from "./utils/load-formula-runtime";

// The built-in functions have names that a formula can call, so a table without the prop checks none.
const NO_FUNCTIONS: ReadonlyArray<FormulaFunction> = [];

/** Whether the table can have a formula. A table without one never loads the code for them. */
function hasFormulas(
  { columns, computedColumns }: DataTableProps,
  model: ComputedColumnsModel,
) {
  if (computedColumns != null && computedColumns.length > 0) return true;
  if (model.length > 0) return true;
  return columns.some((column) => column.allowFormulas === true);
}

/** Returns the state of the formulas: whether their code is here, on its way or not asked for. */
export function getFormulasInitialState(
  input: InitialStateInput,
): FormulasState {
  if (getFormulaRuntime() != null) return { formulaEngine: "ready" };
  const model = input.initialState.computedColumns?.model ?? [];
  const isNeeded = hasFormulas(input.props, model);
  return { formulaEngine: isNeeded ? "loading" : "idle" };
}

/**
 * Creates the formulas of a table. Their code loads at the first formula or computed column. Until
 * then no cell has a result, and the text of a formula stays as it is.
 */
export default function createFormulas(table: Table): FeaturePart<FormulasApi> {
  const { getProps, getState, setState, subscribe } = table.store;
  // Throws here, and not in the first cell, if a function has a name it cannot have.
  checkFunctionNames(getProps().formulaFunctions ?? NO_FUNCTIONS);
  // A second table of the page finds the code and starts with it.
  let runtime: FormulaRuntime | null =
    getFormulaRuntime()?.default(table) ?? null;

  async function load() {
    try {
      const { default: createFormulaRuntime } = await loadFormulaRuntime();
      runtime = createFormulaRuntime(table);
    } catch (error) {
      console.error(error);
      // The rows must not wait any longer. A formula stays a text.
      setState({ formulaEngine: "failed" });
      return;
    }
    // The columns read this key, so every value that came from a formula text is computed again.
    setState({ formulaEngine: "ready" });
  }

  if (getState().formulaEngine === "loading") void load();

  // The subscription lives as long as the store.
  subscribe(() => {
    const { formulaEngine, computedColumns } = getState();
    if (!hasFormulas(getProps(), computedColumns)) return;
    if (runtime != null) runtime.refresh();
    else if (formulaEngine === "idle") {
      setState({ formulaEngine: "loading" });
      void load();
    }
  });

  return {
    api: {
      getFormulaResult: (id, field) =>
        runtime == null ? null : runtime.api.getFormulaResult(id, field),
      toStoredFormula: (source, cell) =>
        runtime == null ? source : runtime.api.toStoredFormula(source, cell),
      toShownFormula: (source, cell) =>
        runtime == null ? source : runtime.api.toShownFormula(source, cell),
      shiftFormula: (source, from, to) =>
        runtime == null ? source : runtime.api.shiftFormula(source, from, to),
    },
    selectors: {},
    onPropsChange(previous) {
      const { formulaFunctions } = getProps();
      if (formulaFunctions !== previous.formulaFunctions) {
        checkFunctionNames(formulaFunctions ?? NO_FUNCTIONS);
      }
    },
  };
}
