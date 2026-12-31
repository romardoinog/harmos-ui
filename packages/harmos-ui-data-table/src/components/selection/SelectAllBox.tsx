import Checkbox, { type CheckboxProps } from "@romardoinog/harmos-ui/Checkbox";

import { useTableValue } from "../../core/table-context";
import { selectSelectAllState } from "../../features/selection/utils/select-all-rows";
import useLabels from "../shell/use-labels";

/** The props of a `Checkbox` that the selection does not decide. */
type SelectAllBoxProps = Omit<
  CheckboxProps,
  "checked" | "indeterminate" | "aria-label"
>;

/**
 * The checkbox that shows if all, some or none of the rows are selected. It selects nothing itself,
 * so the part around it handles the press. It draws nothing if a person can select only one row.
 */
export default function SelectAllBox(props: SelectAllBoxProps) {
  const { selectAllRows, unselectAllRows } = useLabels();
  const state = useTableValue(selectSelectAllState);
  const isSingle = useTableValue(
    ({ store }) => store.getProps().disableMultipleRowSelection === true,
  );
  if (isSingle) return null;
  return (
    <Checkbox
      size="small"
      {...props}
      aria-label={state === "all" ? unselectAllRows : selectAllRows}
      checked={state === "all"}
      indeterminate={state === "some"}
    />
  );
}
