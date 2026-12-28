import { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { CheckIcon } from "@romardoinog/harmos-ui/icons";

interface MenuChoiceProps {
  label: string;
  isChosen: boolean;
  onChoose: () => void;
  /** Whether the menu closes after the choice. Default true. */
  closeOnClick?: boolean;
  /** Whether several choices of the group can be marked at once. Default false. */
  isMultiple?: boolean;
}

/** One of several choices in a menu, with a check mark if it is a current one. */
export default function MenuChoice({
  label,
  isChosen,
  onChoose,
  closeOnClick = true,
  isMultiple = false,
}: MenuChoiceProps) {
  return (
    <MenuItem
      role={isMultiple ? "menuitemcheckbox" : "menuitemradio"}
      closeOnClick={closeOnClick}
      aria-checked={isChosen}
      // The hidden mark keeps the texts in one line.
      icon={<CheckIcon className={isChosen ? undefined : "invisible"} />}
      onClick={onChoose}
    >
      {label}
    </MenuItem>
  );
}
