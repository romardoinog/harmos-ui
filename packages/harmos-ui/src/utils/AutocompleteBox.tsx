import { type ReactNode, type Ref } from "react";
import { Combobox } from "@base-ui/react/combobox";

import { type SelectOption } from "../components/Select";
import getOptionKey from "./getOptionKey";

import { ChevronDownIcon, CloseIcon } from "./icons";

/** The box of an `Autocomplete`: the chosen chips, the input, and the buttons that clear and open. */
export default function AutocompleteBox({
  boxRef,
  input: inputProps,
  multiple,
  labels,
  slot,
}: {
  boxRef: Ref<HTMLDivElement>;
  input: Pick<Combobox.Input.Props, "ref" | "aria-label" | "placeholder">;
  multiple: boolean;
  labels: Readonly<Record<"clear" | "open", string>>;
  slot: Readonly<Record<"box" | "input" | "chip" | "action", string>>;
}) {
  const input = <Combobox.Input {...inputProps} className={slot.input} />;
  return (
    <Combobox.InputGroup ref={boxRef} className={slot.box}>
      {multiple ? (
        <Chips input={input} chip={slot.chip} removeLabel={labels.clear} />
      ) : (
        input
      )}
      <Combobox.Clear aria-label={labels.clear} className={slot.action}>
        <CloseIcon />
      </Combobox.Clear>
      <Combobox.Trigger aria-label={labels.open} className={slot.action}>
        <ChevronDownIcon />
      </Combobox.Trigger>
    </Combobox.InputGroup>
  );
}

/** The chosen options as chips, in front of the input. */
function Chips({
  input,
  chip,
  removeLabel,
}: {
  input: ReactNode;
  chip: string;
  removeLabel: string;
}) {
  return (
    <Combobox.Chips className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 [&>input]:min-w-24 [&>input]:py-0.5">
      <Combobox.Value>
        {(chosen: ReadonlyArray<SelectOption<unknown>>) =>
          chosen.map((option) => (
            <Combobox.Chip key={getOptionKey(option)} className={chip}>
              <span className="truncate">{option.label}</span>
              <Combobox.ChipRemove
                aria-label={`${removeLabel} ${option.label}`}
                // The corner of the chip minus the 4px around the button.
                className="grid size-5 shrink-0 place-items-center rounded-[calc(var(--radius-lg)-0.25rem*var(--corner-scale,1))] hover:bg-ink/14"
              >
                <CloseIcon />
              </Combobox.ChipRemove>
            </Combobox.Chip>
          ))
        }
      </Combobox.Value>
      {input}
    </Combobox.Chips>
  );
}
