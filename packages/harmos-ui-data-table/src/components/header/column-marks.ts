import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { type AggregationFunction } from "../../features/aggregation/types";
import getActiveAggregations from "../../features/aggregation/utils/get-active-aggregations";
import { type ComputedColumnIssue } from "../../features/computed-columns/types";
import { getFormulaRuntime } from "../../features/formulas/utils/load-formula-runtime";

/** What the title of a computed column shows. */
export interface ComputedMark {
  formula: string;
  /** What is wrong with the formula. Null if nothing is. */
  problem: ComputedColumnIssue | null;
  /** False for a column that a person cannot change. */
  isEditable: boolean;
}

/** Counts the rules per field. A rule without its value filters nothing and does not count. */
export const selectFilterCounts = createSelector(
  (table: Table) => ({
    items: table.api.getFilterModel().items,
    columns: table.selectors.columns(),
  }),
  ({ items, columns }, { api }): ReadonlyMap<string, number> => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const column = columns.byField.get(item.field);
      if (column == null) continue;
      const operator = api
        .getFilterOperators(item.field)
        .find(({ value }) => value === item.operator);
      if (operator?.getApplyFilterFn(item, column) == null) continue;
      counts.set(item.field, (counts.get(item.field) ?? 0) + 1);
    }
    return counts;
  },
);

/** Returns the marks of the computed columns by field. */
export const selectComputedMarks = createSelector(
  (table: Table) => {
    const props = table.store.getProps();
    return {
      definitions: table.api.getComputedColumns(),
      columns: props.columns,
      functions: props.formulaFunctions,
      isA1: props.formulaA1Notation,
      isOff: props.disableComputedColumns === true,
      // A computed column shows only after the code of the formulas has loaded.
      hasEngine: table.store.getState().formulaEngine === "ready",
    };
  },
  ({ definitions, columns, isOff }, table) => {
    const marks = new Map<string, ComputedMark>();
    const runtime = getFormulaRuntime();
    if (isOff || definitions.length === 0 || runtime == null) return marks;
    const appFields = new Set(columns.map(({ field }) => field));
    for (const definition of definitions) {
      const { field, formula, editable } = definition;
      // With the same field, the table shows the column of the app and not the computed one.
      if (appFields.has(field)) continue;
      const [issue] = runtime.getComputedColumnIssues(table, definition);
      marks.set(field, {
        formula,
        problem: issue ?? null,
        isEditable: editable !== false,
      });
    }
    return marks;
  },
);

/** The function that a column shows a result of. */
interface AggregationMark {
  functionName: string;
  definition: AggregationFunction;
}

/** Returns the aggregation functions in use by field. */
export const selectAggregationMarks = createSelector(
  (table: Table) => {
    const props = table.store.getProps();
    return {
      // A pivot always aggregates.
      isOff: props.disableAggregation === true && !table.api.isPivotActive(),
      functions: props.aggregationFunctions,
      model: table.api.getAggregationModel(),
      columns: table.selectors.columns(),
    };
  },
  ({ isOff }, table) => {
    const marks = new Map<string, AggregationMark>();
    if (isOff) return marks;
    for (const { field, ...mark } of getActiveAggregations(table)) {
      marks.set(field, mark);
    }
    return marks;
  },
);
