import { type MouseEvent, type ReactNode, useContext } from "react";
import Button from "@romardoinog/harmos-ui/Button";
import { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { ActionsContext } from "./actions-context";
import CellButton from "./CellButton";

/** The props of `ActionsCellItem`. */
export interface ActionsCellItemProps {
  /** The name of the action. In the menu it is the text of the item. */
  label: string;
  /** Shows in the cell with `label` as its name. Without it, the cell shows the label itself. */
  icon?: ReactNode;
  /** Runs on a click, also in the menu. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Makes the action a link. */
  href?: string;
  /** Default false. */
  disabled?: boolean;
  /** Puts the action into the menu at the end of the cell. Default false. */
  showInMenu?: boolean;
  /** Closes the menu after a click. It has no effect outside of the menu. Default true. */
  closeMenuOnClick?: boolean;
}

/** One action of an `ActionsCell`: a button with an icon, or an item of the menu. */
export default function ActionsCellItem({
  label,
  icon,
  onClick,
  href,
  disabled = false,
  closeMenuOnClick = true,
}: ActionsCellItemProps) {
  const { isInMenu, tabIndex } = useContext(ActionsContext);
  if (isInMenu) {
    return (
      <MenuItem
        icon={icon}
        disabled={disabled}
        closeOnClick={closeMenuOnClick}
        render={href == null ? undefined : <a href={href}>{label}</a>}
        onClick={onClick}
      >
        {label}
      </MenuItem>
    );
  }
  if (icon == null) {
    return (
      <Button
        variant="text"
        size="small"
        href={href}
        disabled={disabled}
        tabIndex={disabled ? -1 : tabIndex}
        className="focus-visible:-outline-offset-(--focus-width)"
        onClick={(event) => {
          event.stopPropagation();
          onClick?.(event);
        }}
      >
        {label}
      </Button>
    );
  }
  return (
    <CellButton
      aria-label={label}
      title={label}
      disabled={disabled}
      tabIndex={tabIndex}
      render={href == null ? undefined : <a href={href}>{icon}</a>}
      onClick={onClick}
    >
      {icon}
    </CellButton>
  );
}
