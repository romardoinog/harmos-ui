import { type Table } from "../../../core/table";

/**
 * Whether a click on a row selects it, and not only a click on its checkbox. With `cellSelection`,
 * the click selects a cell, and a copy or a paste would take a selected row before it.
 */
export default function selectsRowOnClick({ store }: Table): boolean {
  const { cellSelection, rowSelection, disableRowSelectionOnClick } =
    store.getProps();
  if (rowSelection === false || cellSelection === true) return false;
  return disableRowSelectionOnClick !== true;
}
