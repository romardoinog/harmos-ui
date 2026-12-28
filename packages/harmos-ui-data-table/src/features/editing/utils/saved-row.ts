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

/**
 * Writes the change of a save over the row that is there now. The save started from `oldRow`, and
 * another field can have a newer value since then, for example from `updateRows`.
 */
export function mergeSavedRow(
  row: object,
  oldRow: object,
  shownRow: object,
): object {
  // The object itself, because an instance of a class loses its private fields in a copy.
  if (Object.is(row, oldRow)) return shownRow;
  const changes = getChangedFields(oldRow, shownRow).map(
    (field): [string, unknown] => [field, Reflect.get(shownRow, field)],
  );
  return { ...row, ...Object.fromEntries(changes) };
}

/** Returns what `updateRows` gets for the answer of the app or the server to a save. */
export function getRowUpdate(
  row: object,
  oldRow: object,
  result: object | RowReplacement,
): object | RowReplacement {
  if (isReplacement(result) || isRemoval(result)) return result;
  return mergeSavedRow(row, oldRow, getShownRow(result, oldRow));
}
