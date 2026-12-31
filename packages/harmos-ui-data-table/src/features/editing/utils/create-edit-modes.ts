import { type Table } from "../../../core/table";
import { type EditMode } from "../types";
import { type Drafts } from "./create-drafts";
import createModeSync, { getRowIdOfKey, getUnitKey } from "./create-mode-sync";
import { type SaveRow } from "./create-row-saver";
import createUnitCloser, { type StopOptions } from "./create-unit-closer";
import { getDraft, getRowDrafts } from "./draft-state";
import { type EditUnit, type ModeModel } from "./mode-models";

/** How a unit starts to edit. */
export interface StartOptions {
  fieldToFocus?: string;
  /** Replaces the value of one cell, for example with the typed key. */
  initial?: { field: string; value: unknown };
}

/** Opens and closes the cells or the rows. The model asks for a mode, and the drafts are the mode. */
export interface EditModes {
  isEditing: (unit: EditUnit) => boolean;
  /** Whether the unit waits for its save. */
  isClosing: (unit: EditUnit) => boolean;
  start: (unit: EditUnit, options: StartOptions) => void;
  stop: (unit: EditUnit, options: StopOptions) => void;
  /** Follows the model after it changed. */
  sync: () => void;
  /** Ends the edits of rows that are gone. */
  dropLostRows: () => void;
}

/** Gives a draft to each cell of the unit that a person can edit. */
function openUnit(
  table: Table,
  drafts: Drafts,
  { id, field }: EditUnit,
  { fieldToFocus, initial }: StartOptions,
) {
  const { api, selectors } = table;
  const candidates =
    field == null ? selectors.columns().visibleFields : [field];
  const fields = candidates.filter((item) => api.isCellEditable(id, item));
  if (field != null && fields.length === 0) return;
  drafts.open(id, fields);
  if (initial != null) void drafts.enter({ id, ...initial });
  if (fieldToFocus != null) api.setCellFocus(id, fieldToFocus);
}

function hasDrafts(table: Table, { id, field }: EditUnit) {
  if (field == null) return getRowDrafts(table, id) != null;
  return getDraft(table, id, field) != null;
}

/** Returns the rows with a draft that the table no longer has. */
function getLostRowKeys(table: Table) {
  const keys = Object.keys(table.store.getState().editRows);
  return keys.filter((key) => getRowIdOfKey(table, key) == null);
}

function toEditEntry({ fieldToFocus }: StartOptions): EditMode {
  return fieldToFocus == null
    ? { mode: "edit" }
    : { mode: "edit", fieldToFocus };
}

function toViewEntry({ ignoreModifications }: StopOptions): EditMode {
  return ignoreModifications === true
    ? { mode: "view", ignoreModifications }
    : { mode: "view" };
}

/** Creates the edit mode of the cells, or the one of the rows. */
export default function createEditModes(
  table: Table,
  {
    model,
    drafts,
    saveRow,
  }: { model: ModeModel; drafts: Drafts; saveRow: SaveRow },
): EditModes {
  // The model cannot hold these options, so they wait here until the mode changes.
  const startOptions = new Map<string, StartOptions>();
  const stopOptions = new Map<string, StopOptions>();

  /** Changes the model, and follows it at once if the app does not control it. */
  function setEntry(unit: EditUnit, entry: EditMode | null) {
    model.setEntry(unit, entry);
    sync();
  }

  function finish(unit: EditUnit) {
    table.store.batch(() => {
      drafts.drop(unit.id, unit.field);
      setEntry(unit, null);
    });
  }

  const { close, isClosing, forgetRow } = createUnitCloser(table, {
    drafts,
    saveRow,
    onDone: finish,
    onRefused: (unit) => setEntry(unit, { mode: "edit" }),
  });

  const sync = createModeSync(table, model, (unit, entry) => {
    const key = getUnitKey(unit);
    const isOpen = hasDrafts(table, unit);
    if (entry.mode === "edit") {
      const options = startOptions.get(key);
      startOptions.delete(key);
      if (!isOpen) openUnit(table, drafts, unit, { ...entry, ...options });
      return;
    }
    const options = stopOptions.get(key);
    stopOptions.delete(key);
    if (isOpen) void close(unit, { ...entry, ...options });
  });

  return {
    isEditing: (unit) => hasDrafts(table, unit),
    isClosing,
    start(unit, options) {
      startOptions.set(getUnitKey(unit), options);
      setEntry(unit, toEditEntry(options));
    },
    stop(unit, options) {
      stopOptions.set(getUnitKey(unit), options);
      setEntry(unit, toViewEntry(options));
    },
    sync,
    dropLostRows() {
      for (const key of getLostRowKeys(table)) {
        forgetRow(key);
        for (const { id, field } of model.getEntries()) {
          if (id === key) finish({ id, field });
        }
        drafts.drop(key, null);
      }
    },
  };
}
