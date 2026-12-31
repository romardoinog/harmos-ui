import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";

/** Whether a row can be selected. A footer, a pinned row and a loading row cannot. */
export default function isRowSelectable(table: Table, id: RowId): boolean {
  const node = table.selectors.rowTree().nodes.get(id) ?? null;
  if (node == null || id === ROOT_ROW_ID) return false;
  if (node.type !== "leaf" && node.type !== "group") return false;
  const { isRowSelectable: allows } = table.store.getProps();
  if (allows == null) return true;
  const row = table.api.getRow(id);
  // The group of a grouped column has no row to ask about.
  return row == null || allows({ id, row, api: table.api });
}

/**
 * Returns `isRowSelectable` with a memory. It asks the app once per row, and again only after the
 * rows or the function of the app change. Each such change returns a new function.
 */
export const selectSelectableCheck = createSelector(
  (table: Table) => ({
    allows: table.store.getProps().isRowSelectable,
    tree: table.selectors.rowTree(),
  }),
  ({ allows }, table): ((id: RowId) => boolean) => {
    if (allows == null) return (id) => isRowSelectable(table, id);
    const answers = new Map<RowId, boolean>();
    return (id) => {
      const answer = answers.get(id) ?? isRowSelectable(table, id);
      answers.set(id, answer);
      return answer;
    };
  },
);
