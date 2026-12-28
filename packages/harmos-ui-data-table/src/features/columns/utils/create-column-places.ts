import createModel from "../../../core/create-model";
import { type Table } from "../../../core/table";
import { type ColumnsApi, type PinnedColumnsModel } from "../types";

type ColumnPlacesApi = Pick<
  ColumnsApi,
  | "setColumnIndex"
  | "setColumnVisibility"
  | "setColumnVisibilityModel"
  | "pinColumn"
  | "unpinColumn"
  | "isColumnPinned"
  | "getPinnedColumns"
  | "setPinnedColumns"
>;

/** Takes a column away from both edges. */
function withoutField(
  { start = [], end = [] }: PinnedColumnsModel,
  field: string,
) {
  return {
    start: start.filter((item) => item !== field),
    end: end.filter((item) => item !== field),
  };
}

/** Moves a column to the place of the column that has the target index now, and reports it. */
function setColumnIndex(
  table: Table,
  field: string,
  targetIndex: number,
  useVisibleColumns: boolean,
) {
  const { getState, getProps, setState, batch } = table.store;
  const { orderedFields, visibleFields } = table.selectors.columns();
  const fields = useVisibleColumns ? visibleFields : orderedFields;
  const target = fields[Math.max(0, Math.min(targetIndex, fields.length - 1))];
  // Without a shown column, there is no place to move to.
  if (target === undefined) return;
  const oldIndex = orderedFields.indexOf(field);
  const nextIndex = orderedFields.indexOf(target);
  if (oldIndex === -1 || nextIndex === oldIndex) return;
  const change = { field, oldIndex, targetIndex: nextIndex };
  const nextFields = orderedFields
    .toSpliced(oldIndex, 1)
    .toSpliced(nextIndex, 0, field);
  // A pivot shows other columns. The order of the hidden ones stays for the time after it.
  const known = new Set(nextFields);
  for (const other of getState().columnOrder) {
    if (!known.has(other)) nextFields.push(other);
  }
  batch(() => {
    setState({ columnOrder: nextFields });
    getProps().onColumnOrderChange?.(change);
    table.events.publish("columnOrderChange", change);
  });
}

/** Creates the methods that order, hide and pin columns. */
export default function createColumnPlaces(table: Table): ColumnPlacesApi {
  const { getState, getProps, setState } = table.store;

  const visibility = createModel(table, {
    readProp: () => getProps().columnVisibilityModel,
    readState: () => getState().columnVisibilityModel,
    writeState: (columnVisibilityModel) => setState({ columnVisibilityModel }),
    onChange: (model) => getProps().onColumnVisibilityModelChange?.(model),
    event: { name: "columnVisibilityModelChange", toParams: (model) => model },
  });
  const pinned = createModel(table, {
    readProp: () => getProps().pinnedColumns,
    readState: () => getState().pinnedColumns,
    writeState: (pinnedColumns) => setState({ pinnedColumns }),
    onChange: (model) => getProps().onPinnedColumnsChange?.(model),
    event: null,
  });

  return {
    setColumnIndex: (field, targetIndex, useVisibleColumns = false) =>
      setColumnIndex(table, field, targetIndex, useVisibleColumns),
    setColumnVisibility(field, isVisible) {
      const model = visibility.get();
      if ((model[field] !== false) === isVisible) return;
      visibility.set({ ...model, [field]: isVisible });
    },
    setColumnVisibilityModel: visibility.set,
    pinColumn(field, side) {
      const model = pinned.get();
      if (model[side]?.includes(field) === true) return;
      const rest = withoutField(model, field);
      pinned.set({ ...rest, [side]: [...rest[side], field] });
    },
    unpinColumn(field) {
      const model = pinned.get();
      const { start = [], end = [] } = model;
      if (!start.includes(field) && !end.includes(field)) return;
      pinned.set(withoutField(model, field));
    },
    isColumnPinned: (field) => table.api.getColumn(field)?.pinnedSide ?? null,
    getPinnedColumns: pinned.get,
    setPinnedColumns: pinned.set,
  };
}
