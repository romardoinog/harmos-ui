import { Combobox } from "@base-ui/react/combobox";

import { type SelectOption } from "../components/Select";
import getOptionKey from "./getOptionKey";

import { CheckIcon } from "./icons";

/** The list of matches below an `Autocomplete`, or a text if there is none. */
export default function AutocompleteOptions({
  slot,
  emptyText,
}: {
  slot: Readonly<Record<"popup" | "empty" | "list" | "option", string>>;
  emptyText: string;
}) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={6} className="z-50 outline-none">
        <Combobox.Popup className={slot.popup}>
          <Combobox.Empty className={slot.empty}>{emptyText}</Combobox.Empty>
          <Combobox.List className={`${slot.list} data-empty:p-0`}>
            {(option: SelectOption<unknown>) => (
              <Combobox.Item
                key={getOptionKey(option)}
                value={option}
                disabled={option.disabled}
                className={slot.option}
              >
                <span className="min-w-0 flex-1">{option.label}</span>
                <Combobox.ItemIndicator className="shrink-0 text-lg">
                  <CheckIcon />
                </Combobox.ItemIndicator>
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}
