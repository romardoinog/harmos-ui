import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type DataTableProps } from "../../types/props";
import { type ComputedColumnsModel } from "../computed-columns/types";
import {
  type FormulaFunction,
  type FormulasApi,
  type FormulasState,
} from "./types";
import checkFunctionNames from "./utils/check-function-names";
import loadFormulaRuntime, {
  getFormulaRuntime,
} from "./utils/load-formula-runtime";

// Read from the module without an import statement. An import of the type alone stays in the file
// as an import of the module, which loads the code of the formulas with the table.
type FormulaRuntime = ReturnType<
  typeof import("./create-formula-runtime").default
>;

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

/**
 * Whether a table with these props computes formulas from its start. `DataTable` loads their code
 * before it creates such a table.
 */
export function needsFormulas(props: DataTableProps): boolean {
  // A data source has no rows that a formula can read, so its first request must not wait.
  if (props.dataSource != null) return false;
  // A stored state can be damaged, so the model is no array for sure.
  const model = props.initialState?.computedColumns?.model;
  return hasFormulas(props, Array.isArray(model) ? model : []);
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

/** Creates the methods. Without the code, no cell has a result and the text of a formula stays. */
function createApi(getRuntime: () => FormulaRuntime | null): FormulasApi {
  return {
    getFormulaResult: (id, field) =>
      getRuntime()?.api.getFormulaResult(id, field) ?? null,
    toStoredFormula: (source, cell) =>
      getRuntime()?.api.toStoredFormula(source, cell) ?? source,
    toShownFormula: (source, cell) =>
      getRuntime()?.api.toShownFormula(source, cell) ?? source,
    shiftFormula: (source, from, to) =>
      getRuntime()?.api.shiftFormula(source, from, to) ?? source,
  };
}

/**
 * Creates the formulas of a table. Their code loads at the first formula or computed column. Until
 * then no cell has a result, and the text of a formula stays as it is.
 */
export default function createFormulas(table: Table): FeaturePart<FormulasApi> {
  const { getProps, getState, setState, subscribe } = table.store;
  // Throws here, and not in the first cell, if a function has a name it cannot have.
  checkFunctionNames(getProps().formulaFunctions ?? NO_FUNCTIONS);
  let runtime: FormulaRuntime | null = null;

  /** Returns the code for this table as soon as the page has it, also if another table loaded it. */
  function getRuntime() {
    runtime ??= getFormulaRuntime()?.default(table) ?? null;
    return runtime;
  }

  // A table asks for the code one time. After a failed load, its formulas stay texts.
  let hasAsked = false;

  async function load() {
    hasAsked = true;
    try {
      await loadFormulaRuntime();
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
    const current = getRuntime();
    if (current == null) {
      // The change of the model that brought the first formula can have set "loading" already.
      if (hasAsked) return;
      setState({ formulaEngine: "loading" });
      void load();
    } else if (formulaEngine === "ready") current.refresh();
    // With the code already here, the first formula of the table does not wait. The new state
    // calls this subscriber again, which then runs the formulas.
    else setState({ formulaEngine: "ready" });
  });

  return {
    api: createApi(getRuntime),
    selectors: {},
    onPropsChange(previous) {
      const { formulaFunctions } = getProps();
      if (formulaFunctions !== previous.formulaFunctions) {
        checkFunctionNames(formulaFunctions ?? NO_FUNCTIONS);
      }
    },
  };
}
