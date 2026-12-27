import createModel from "../../../core/create-model";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type RowSelectionModel } from "../types";
import changeRowSelection from "./change-row-selection";
import isRowSelectable from "./is-row-selectable";
import {
  EMPTY_ROW_SELECTION,
  getKnownSelection,
  isSameRowSelection,
} from "./row-selection-model";
import { getAllRowsSelection } from "./select-all-rows";

/** Reads and changes the selected rows. */
export interface RowSelection {
  get: () => RowSelectionModel;
  set: (model: RowSelectionModel) => void;
  isSelected: (id: RowId) => boolean;
  select: (
    ids: ReadonlyArray<RowId>,
    isSelected: boolean,
    resets: boolean,
  ) => void;
  selectAll: (isSelected: boolean, isPageOnly: boolean) => void;
  /** Drops the rows that are gone. */
  dropUnknown: () => void;
}

function createRowModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel(table, {
    readProp: () => getProps().rowSelectionModel,
    readState: () => getState().rowSelectionModel,
    writeState: (rowSelectionModel) => setState({ rowSelectionModel }),
    onChange: (model) => getProps().onRowSelectionModelChange?.(model),
    event: { name: "rowSelectionChange", toParams: (model) => model },
  });
}

/** Creates the selection of the rows. */
export default function createRowSelection(table: Table): RowSelection {
  const model = createRowModel(table);

  const isSingle = () =>
    table.store.getProps().disableMultipleRowSelection === true;

  function set(next: RowSelectionModel) {
    let known = getKnownSelection(table, next);
    if (isSingle() && known.type === "include" && known.ids.size > 1) {
      known = { type: "include", ids: new Set([...known.ids].slice(0, 1)) };
    }
    if (!isSameRowSelection(model.get(), known)) model.set(known);
  }

  return {
    get: model.get,
    set,
    isSelected(id) {
      const { type, ids } = model.get();
      if (type === "include") return ids.has(id);
      return !ids.has(id) && isRowSelectable(table, id);
    },
    select(ids, isSelected, resets) {
      const usable = isSelected
        ? ids.filter((id) => isRowSelectable(table, id))
        : ids;
      if (ids.length > 0 && usable.length === 0) return;
      const replaces = isSelected && isSingle();
      const base = resets || replaces ? EMPTY_ROW_SELECTION : model.get();
      const changed = replaces ? usable.slice(0, 1) : usable;
      set(changeRowSelection(table, base, changed, isSelected));
    },
    selectAll(isSelected, isPageOnly) {
      if (isSingle()) return;
      set(getAllRowsSelection(table, isSelected, isPageOnly));
    },
    dropUnknown() {
      const known = getKnownSelection(table, model.get());
      if (!Object.is(known, model.get())) model.set(known);
    },
  };
}
