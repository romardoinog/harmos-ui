import { type Table } from "../../../core/table";

/** Returns the row with new values. A `valueSetter` decides where the value of its column goes. */
export default function applyValues(
  table: Table,
  row: object,
  values: Readonly<Record<string, unknown>>,
): object {
  let newRow = row;
  for (const field of Object.keys(values)) {
    const column = table.api.getColumn(field);
    const value = values[field];
    newRow =
      column?.valueSetter == null
        ? { ...newRow, [field]: value }
        : column.valueSetter(value, newRow, column);
  }
  return newRow;
}
