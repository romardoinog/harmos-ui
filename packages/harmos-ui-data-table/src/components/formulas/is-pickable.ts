import { type Table } from "../../core/table";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { type CellCoordinates } from "../../features/selection/types";

/**
 * Whether the formula of the cell `owner` can read the cell that the person points at. It needs no
 * code that reads a formula, so the plain field for a formula asks it too.
 */
export default function isPickable(
  table: Table,
  owner: CellCoordinates,
  { id, field }: CellCoordinates,
): boolean {
  const { api } = table;
  const isOwn = id === owner.id && field === owner.field;
  if (isOwn || api.getCellMode(id, field) === "edit") return false;
  if (api.getColumn(field)?.type === "actions") return false;
  const view = selectFormulaView(table);
  if (view.pinnedIds.has(id) || view.getRowPosition(id) == null) return false;
  return view.getColumnPosition(field) != null;
}
