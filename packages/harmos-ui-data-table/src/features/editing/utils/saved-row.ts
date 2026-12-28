import { type RowReplacement } from "../../rows/types";
import isSameValue from "./is-same-value";

/** Whether the app returned an object to store as it is. */
export function isReplacement(
  result: object | RowReplacement,
): result is RowReplacement {
  return "_action" in result && result._action === "replace";
}

/** Whether the app returned the order to delete the row. */
export function isRemoval(result: object): boolean {
  return "_action" in result && result._action === "delete";
}

/** Returns the row that the table shows after a save. */
export function getShownRow(
  result: object | RowReplacement,
  oldRow: object,
): object {
  if (isReplacement(result)) return result.row;
  return isRemoval(result) ? result : { ...oldRow, ...result };
}

/** Lists the fields in which two versions of a row differ. */
export function getChangedFields(
  oldRow: object,
  newRow: object,
): ReadonlyArray<string> {
  return Object.keys({ ...oldRow, ...newRow }).filter(
    (field) =>
      !isSameValue(Reflect.get(oldRow, field), Reflect.get(newRow, field)),
  );
}

/** A row on its way through a save, with the answer. */
interface RowSave {
  /** The row at the start of the save. */
  oldRow: object;
  /** The row that the app or the server was asked to save. */
  sentRow: object;
  result: object | RowReplacement;
}

/**
 * Writes the change of a save over the row that is there now. The save started from `oldRow`, and
 * another field can have a newer value since then, for example from `updateRows`.
 */
export function mergeSavedRow(
  row: object,
  { oldRow, sentRow, result }: RowSave,
): object {
  const shownRow = getShownRow(result, oldRow);
  // The object itself, because an instance of a class loses its private fields in a copy.
  if (Object.is(row, oldRow)) return shownRow;
  const changes = Object.entries(shownRow).filter(([field, value]) => {
    if (!isSameValue(Reflect.get(oldRow, field), value)) return true;
    // The answer set the field back, and the app can show the sent value already.
    const isAnswered = Object.hasOwn(result, field);
    return isAnswered && !isSameValue(Reflect.get(sentRow, field), value);
  });
  return { ...row, ...Object.fromEntries(changes) };
}

/** Returns what `updateRows` gets for the answer to a save. */
export function getRowUpdate(
  row: object,
  save: RowSave,
): object | RowReplacement {
  const { result } = save;
  if (isReplacement(result) || isRemoval(result)) return result;
  return mergeSavedRow(row, save);
}
