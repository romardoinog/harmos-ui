import { type SelectionProps } from "../types";

/** Whether each row has a checkbox that selects it. */
export default function hasCheckboxSelection({
  checkboxSelection,
  rowSelection,
}: Pick<SelectionProps, "checkboxSelection" | "rowSelection">): boolean {
  return checkboxSelection === true && rowSelection !== false;
}
