import createModel, { type Model } from "../../../core/create-model";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type EditMode } from "../types";
import { omitKey } from "./draft-state";

/** What starts and stops to edit together: one cell, or with a null field the whole row. */
export interface EditUnit {
  id: RowId;
  field: string | null;
}

/** One entry of a model. The id is a text, because it is the key of an object. */
export interface ModeEntry {
  id: string;
  field: string | null;
  entry: EditMode;
}

/** Reads and changes `cellModesModel` or `rowModesModel` in the same way. */
export interface ModeModel {
  /** The model itself, to see if it changed. */
  getValue: () => object;
  getEntries: () => ReadonlyArray<ModeEntry>;
  /** Null takes the unit out of the model. */
  setEntry: (unit: EditUnit, entry: EditMode | null) => void;
}

function withEntry<Value>(
  record: Readonly<Record<string, Value>>,
  key: string,
  value: Value | null,
): Readonly<Record<string, Value>> {
  if (value != null) return { ...record, [key]: value };
  return Object.hasOwn(record, key) ? omitKey(record, key) : record;
}

/** Connects the modes of the cells with `cellModesModel`. */
export function createCellModeModel(table: Table): ModeModel {
  const { getState, getProps, setState } = table.store;
  const model = createModel(table, {
    readProp: () => getProps().cellModesModel,
    readState: () => getState().cellModesModel,
    writeState: (cellModesModel) => setState({ cellModesModel }),
    onChange: (next) => getProps().onCellModesModelChange?.(next),
    event: null,
  });
  return {
    getValue: model.get,
    getEntries() {
      const entries: Array<ModeEntry> = [];
      for (const [id, fields] of Object.entries(model.get())) {
        for (const [field, entry] of Object.entries(fields)) {
          entries.push({ id, field, entry });
        }
      }
      return entries;
    },
    setEntry({ id, field }, entry) {
      if (field == null) return;
      const modes = model.get();
      const before = Object.hasOwn(modes, id) ? (modes[id] ?? {}) : {};
      const fields = withEntry(before, field, entry);
      if (Object.is(fields, before)) return;
      const isEmpty = Object.keys(fields).length === 0;
      model.set(withEntry(modes, String(id), isEmpty ? null : fields));
    },
  };
}

/** Connects the modes of the rows with `rowModesModel`. */
export function createRowModeModel(table: Table): ModeModel {
  const { getState, getProps, setState } = table.store;
  const model: Model<Readonly<Record<string, EditMode>>> = createModel(table, {
    readProp: () => getProps().rowModesModel,
    readState: () => getState().rowModesModel,
    writeState: (rowModesModel) => setState({ rowModesModel }),
    onChange: (next) => getProps().onRowModesModelChange?.(next),
    event: null,
  });
  return {
    getValue: model.get,
    getEntries: () =>
      Object.entries(model.get()).map(([id, entry]) => ({
        id,
        field: null,
        entry,
      })),
    setEntry: ({ id }, entry) =>
      model.set(withEntry(model.get(), String(id), entry)),
  };
}
