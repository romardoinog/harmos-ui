import { type Table } from "../../core/table";
import { type CellCoordinates } from "../../features/selection/types";

/**
 * Whether the save of a cell in edit mode runs, or the one of its row in row mode. The mode is
 * `view` then, and the draft is still there.
 */
export default function isSaving(
  { store }: Table,
  { id, field }: CellCoordinates,
): boolean {
  const props = store.getProps();
  const state = store.getState();
  if (props.editMode === "row") {
    const rowModes = props.rowModesModel ?? state.rowModesModel;
    return Object.hasOwn(rowModes, id) && rowModes[id]?.mode === "view";
  }
  const cellModes = props.cellModesModel ?? state.cellModesModel;
  const fields = Object.hasOwn(cellModes, id) ? cellModes[id] : null;
  if (fields == null || !Object.hasOwn(fields, field)) return false;
  return fields[field]?.mode === "view";
}
