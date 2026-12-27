import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";

/** Whether the app gives content for the detail panel of a row. A pinned row never has a panel. */
export default function hasDetailPanel(table: Table, id: RowId): boolean {
  const { getDetailPanelContent } = table.store.getProps();
  // `sourceRows` lacks the pinned rows, which `api.getRow` finds.
  const row = table.selectors.sourceRows().get(id) ?? null;
  if (getDetailPanelContent == null || row == null) return false;
  return getDetailPanelContent({ id, row, api: table.api }) != null;
}
