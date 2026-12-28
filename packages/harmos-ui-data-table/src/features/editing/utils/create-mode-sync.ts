import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type EditMode } from "../types";
import { type EditUnit, type ModeModel } from "./mode-models";

/** Returns the same text for the same cell or row, also if one id is a number and one a text. */
export function getUnitKey({ id, field }: EditUnit): string {
  return JSON.stringify([String(id), field]);
}

/** Returns the id behind the key of an object, which is always a text. Null if the row is gone. */
export function getRowIdOfKey({ api }: Table, key: string): RowId | null {
  if (api.getRow(key) != null) return key;
  const id = Number(key);
  return String(id) === key && api.getRow(id) != null ? id : null;
}

/**
 * Returns a function that compares the model with the last one, and passes on each unit whose mode
 * changed. The options of an entry count only at that moment.
 */
export default function createModeSync(
  table: Table,
  model: ModeModel,
  onModeChange: (unit: EditUnit, entry: EditMode) => void,
): () => void {
  let lastModel: object | null = null;
  let lastModes: ReadonlyMap<string, EditMode["mode"]> = new Map();

  return () => {
    const next = model.getValue();
    if (Object.is(next, lastModel)) return;
    const modes = new Map<string, EditMode["mode"]>();
    const changes: Array<{ unit: EditUnit; entry: EditMode }> = [];
    let hasUnknownRow = false;
    for (const { id: rowKey, field, entry } of model.getEntries()) {
      const id = getRowIdOfKey(table, rowKey);
      // Nothing follows the mode of a row that is not there, so it must count as new later.
      if (id == null) {
        hasUnknownRow = true;
        continue;
      }
      const key = getUnitKey({ id: rowKey, field });
      modes.set(key, entry.mode);
      if (lastModes.get(key) === entry.mode) continue;
      changes.push({ unit: { id, field }, entry });
    }
    // The next call reads the same model again, because the row can be there by then.
    lastModel = hasUnknownRow ? null : next;
    lastModes = modes;
    // A change can call this function again, so it comes after the new model is stored.
    for (const { unit, entry } of changes) onModeChange(unit, entry);
  };
}
