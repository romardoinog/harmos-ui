import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import loadFormulaRuntime from "../formulas/utils/load-formula-runtime";
import { type ComputedColumnsApi, type ComputedColumnsState } from "./types";
import createModelChanges from "./utils/create-model-changes";

/** Returns the state of the computed columns from the initial state. */
export function getComputedColumnsInitialState(
  input: InitialStateInput,
): ComputedColumnsState {
  return {
    computedColumns: input.initialState.computedColumns?.model ?? [],
    computedColumnEditor: null,
  };
}

/**
 * Creates the model of the computed columns and the state of their editor. The pivoting feature
 * adds the columns to the table, and the formulas feature computes their cells.
 */
export default function createComputedColumns(
  table: Table,
): FeaturePart<ComputedColumnsApi> {
  const { getProps, setState } = table.store;
  const model = createModelChanges(table);

  /** Whether a column of the app or of the model has the field already. */
  function isTaken(field: string) {
    const hasField = (column: { field: string }) => column.field === field;
    return getProps().columns.some(hasField) || model.get().some(hasField);
  }

  return {
    api: {
      getComputedColumns: model.get,
      setComputedColumns: (next, options) => model.change(next, options ?? {}),
      addComputedColumn(definition, { columnIndex, undoable } = {}) {
        const { field } = definition;
        if (isTaken(field)) return;
        const places = new Map<string, number>();
        if (columnIndex != null) places.set(field, columnIndex);
        model.change([...model.get(), definition], { undoable, places });
      },
      updateComputedColumn(field, changes, options) {
        const columns = model.get();
        if (!columns.some((column) => column.field === field)) return;
        const next = columns.map((column) =>
          // The field stays, also if an app without types passes another one.
          column.field === field ? { ...column, ...changes, field } : column,
        );
        model.change(next, options ?? {});
      },
      removeComputedColumn(field, options) {
        const columns = model.get();
        const next = columns.filter((column) => column.field !== field);
        if (next.length < columns.length) model.change(next, options ?? {});
      },
      async validateComputedColumn(definition) {
        // The check reads the formula, and that code loads on demand.
        const { getComputedColumnIssues } = await loadFormulaRuntime();
        const issues = getComputedColumnIssues(table, definition);
        return { isValid: issues.length === 0, issues };
      },
      showComputedColumnEditor: (field, columnIndex) =>
        setState({
          computedColumnEditor: {
            field: field ?? null,
            columnIndex: columnIndex ?? null,
          },
        }),
      hideComputedColumnEditor: () => setState({ computedColumnEditor: null }),
    },
    selectors: {},
    onPropsChange: model.takeProps,
  };
}
