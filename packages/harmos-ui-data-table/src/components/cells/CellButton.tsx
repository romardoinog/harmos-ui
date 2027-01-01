import IconButton, {
  type IconButtonBaseProps,
  type IconButtonName,
} from "@romardoinog/harmos-ui/IconButton";

import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";

/**
 * The size of a small button in a row on a touch screen, where the 44px of `IconButton` do not
 * fit. An invisible box adds the missing height to its target, and the cell cuts it at the row.
 */
export const ROW_TOUCH_SIZE =
  "pointer-coarse:relative pointer-coarse:min-h-8 pointer-coarse:min-w-8 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5";

/** The props of `IconButton` without `size`: the view of the table sets the size. */
type CellButtonProps = IconButtonName & Omit<IconButtonBaseProps, "size">;

/**
 * A small button inside of a cell. A click on it never counts as a click on the cell or the row.
 * Give it the `tabIndex` of the cell, so the Tab key reaches it only in the focused cell.
 */
export default function CellButton({
  onClick,
  disabled,
  tabIndex,
  className = "",
  ...props
}: CellButtonProps) {
  const isCards = useTableValue(showsCards);
  const touchSize = isCards ? "" : ROW_TOUCH_SIZE;
  return (
    <IconButton
      // A double-click on the cell opens its editor.
      onDoubleClick={(event) => event.stopPropagation()}
      {...props}
      size={isCards ? "medium" : "small"}
      disabled={disabled}
      // A disabled button cannot take the focus, so the cell keeps it.
      tabIndex={disabled === true ? -1 : tabIndex}
      // The cell cuts what stands outside of it, so the focus ring stands inside of the button.
      className={`focus-visible:-outline-offset-(--focus-width) ${touchSize} ${className}`}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
    />
  );
}
