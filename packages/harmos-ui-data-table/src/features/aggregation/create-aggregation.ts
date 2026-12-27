import createModel from "../../core/create-model";
import createSelector from "../../core/create-selector";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import {
  type AggregationApi,
  type AggregationModel,
  type AggregationState,
} from "./types";
import createAggregationSelector from "./utils/create-aggregation-selector";

/** Returns the state of the aggregation from the initial state. */
export function getAggregationInitialState(
  input: InitialStateInput,
): AggregationState {
  return { aggregationModel: input.initialState.aggregation?.model ?? {} };
}

/** Reads the function of each pivot column, which is the only one that the column offers. */
const selectPivotAggregationModel = createSelector(
  (table: Table) => ({ columns: table.selectors.sourceColumns() }),
  ({ columns }): AggregationModel => {
    const model: Record<string, string> = {};
    for (const { field, availableAggregationFunctions } of columns) {
      const functionName = availableAggregationFunctions?.[0];
      if (functionName !== undefined) model[field] = functionName;
    }
    return model;
  },
);

/**
 * Creates the aggregation. While a pivot is active, its columns make the model, and a change of
 * the model of the app counts after the pivot ends.
 */
export default function createAggregation(
  table: Table,
): FeaturePart<AggregationApi, "aggregation"> {
  const { getState, getProps, setState } = table.store;
  const model = createModel(table, {
    readProp: () => getProps().aggregationModel,
    readState: () => getState().aggregationModel,
    writeState: (aggregationModel) => setState({ aggregationModel }),
    onChange: (next) => getProps().onAggregationModelChange?.(next),
    event: { name: "aggregationModelChange", toParams: (next) => next },
  });

  return {
    api: {
      getAggregationModel: () =>
        table.api.isPivotActive()
          ? selectPivotAggregationModel(table)
          : model.get(),
      setAggregationModel: model.set,
    },
    selectors: { aggregation: createAggregationSelector(table) },
  };
}
