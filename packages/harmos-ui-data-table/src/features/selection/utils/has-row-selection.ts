import { type Table } from "../../../core/table";
import hasCheckboxSelection from "./has-checkbox-selection";
import selectsRowOnClick from "./selects-row-on-click";

/** Whether a person can select rows with a checkbox or with a click on a row. */
export default function hasRowSelection(table: Table): boolean {
  if (selectsRowOnClick(table)) return true;
  return hasCheckboxSelection(table.store.getProps());
}
