import { useState } from "react";
import IconButton from "@romardoinog/harmos-ui/IconButton";
import Menu from "@romardoinog/harmos-ui/Menu";

import { type FilterOperator } from "../../features/filtering/types";
import { getOperatorLabel } from "../panels/describe-rule";
import useLabels from "../shell/use-labels";
import MenuChoice from "./MenuChoice";

import { FilterIcon } from "../toolbar/icons";

interface FilterOperatorMenuProps {
  /** The title of the column. */
  title: string;
  operators: ReadonlyArray<FilterOperator>;
  chosen: FilterOperator;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onPick: (operator: FilterOperator) => void;
}

/** The button in a header filter that shows the operator, with the menu to pick another one. */
export default function FilterOperatorMenu({
  title,
  operators,
  chosen,
  isOpen,
  onOpenChange,
  onPick,
}: FilterOperatorMenuProps) {
  const labels = useLabels();
  const [button, setButton] = useState<HTMLElement | null>(null);
  const name = labels.headerFilterOperator(title);
  const isDefault = chosen === operators[0];
  // The first operator is the usual one, so an icon says enough and leaves room for the value.
  const shortName =
    chosen.headerLabel ?? (isDefault ? null : getOperatorLabel(chosen, labels));
  return (
    <>
      <IconButton
        ref={setButton}
        aria-label={name}
        aria-description={getOperatorLabel(chosen, labels)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        tabIndex={-1}
        size="small"
        // An operator without a value leaves the field after it empty, and its name takes the room.
        className="flex h-auto w-auto max-w-2/5 min-w-6 shrink-0 items-center justify-center rounded-(--inner-corner) px-1 text-muted focus-visible:-outline-offset-(--focus-width) has-[~div:empty]:max-w-full pointer-coarse:min-h-0 pointer-coarse:min-w-8"
        onClick={() => onOpenChange(!isOpen)}
      >
        {shortName == null ? (
          <FilterIcon />
        ) : (
          <span className="truncate text-[0.8125rem]/5">{shortName}</span>
        )}
      </IconButton>
      <Menu
        open={isOpen}
        onClose={() => onOpenChange(false)}
        anchorEl={button}
        aria-label={name}
      >
        {operators.map((operator) => (
          <MenuChoice
            key={operator.value}
            label={getOperatorLabel(operator, labels)}
            isChosen={operator === chosen}
            onChoose={() => onPick(operator)}
          />
        ))}
      </Menu>
    </>
  );
}
