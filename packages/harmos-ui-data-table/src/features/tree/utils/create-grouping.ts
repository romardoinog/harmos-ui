import createModel from "../../../core/create-model";
import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowGroupingModel, type TreeApi } from "../types";

type GroupingApi = Pick<
  TreeApi,
  | "getRowGroupingModel"
  | "setRowGroupingModel"
  | "addRowGroupingCriteria"
  | "removeRowGroupingCriteria"
  | "setRowGroupingCriteriaIndex"
>;

const selectPivotFields = createSelector(
  (table: Table) => ({ rows: table.api.getPivotModel().rows }),
  ({ rows }): RowGroupingModel => {
    const fields: Array<string> = [];
    for (const { field, hidden } of rows) {
      if (hidden !== true) fields.push(field);
    }
    return fields;
  },
);

/**
 * Creates the methods about the fields that make the groups. While a pivot is active, its rows
 * make the groups, and a change of the model counts after the pivot ends.
 */
export default function createGrouping(table: Table): GroupingApi {
  const { getState, getProps, setState } = table.store;
  const model = createModel(table, {
    readProp: () => getProps().rowGroupingModel,
    readState: () => getState().rowGroupingModel,
    writeState: (rowGroupingModel) => setState({ rowGroupingModel }),
    onChange: (next) => getProps().onRowGroupingModelChange?.(next),
    event: { name: "rowGroupingModelChange", toParams: (next) => next },
  });

  return {
    getRowGroupingModel: () =>
      table.api.isPivotActive() ? selectPivotFields(table) : model.get(),
    setRowGroupingModel: model.set,
    addRowGroupingCriteria(field, index) {
      const fields = model.get();
      if (fields.includes(field)) return;
      model.set(fields.toSpliced(index ?? fields.length, 0, field));
    },
    removeRowGroupingCriteria(field) {
      const fields = model.get();
      if (!fields.includes(field)) return;
      model.set(fields.filter((item) => item !== field));
    },
    setRowGroupingCriteriaIndex(field, targetIndex) {
      const fields = model.get();
      const index = fields.indexOf(field);
      if (index === -1 || index === targetIndex) return;
      model.set(fields.toSpliced(index, 1).toSpliced(targetIndex, 0, field));
    },
  };
}
