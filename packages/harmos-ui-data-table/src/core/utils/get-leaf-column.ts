import { type ColumnState } from "../../types/column";
import { type Table } from "../table";

/** Returns the column whose value a row shows inside of its group. */
export default function getLeafColumn(
  table: Table,
  { leafField }: ColumnState,
): ColumnState | null {
  if (leafField == null) return null;
  return table.selectors.columns().byField.get(leafField) ?? null;
}
