import { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { CheckIcon } from "@romardoinog/harmos-ui/icons";

interface MenuChoiceProps {
  label: string;
  isChosen: boolean;
  onChoose: () => void;
}

/** One of several choices in a menu, with a check mark if it is the current one. */
export default function MenuChoice({
  label,
  isChosen,
  onChoose,
}: MenuChoiceProps) {
  return (
    <MenuItem
      role="menuitemradio"
      aria-checked={isChosen}
      // The hidden mark keeps the texts in one line.
      icon={<CheckIcon className={isChosen ? undefined : "invisible"} />}
      onClick={onChoose}
    >
      {label}
    </MenuItem>
  );
}
