import { useRef } from "react";
import { Select as BaseSelect } from "@base-ui/react/select";

import useFormValue from "../hooks/useFormValue";
import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { POPUP, POPUP_ITEM, POPUP_LIST } from "../utils/classes";
import {
  FIELD_ICON,
  FIELD_STYLES,
  FieldFrame,
  type FieldProps,
  type FieldSlot,
} from "../utils/field";
import getOptionKey from "../utils/getOptionKey";

import { CheckIcon, ChevronDownIcon } from "../utils/icons";

const styles = createStyles({
  ...FIELD_STYLES,
  slots: {
    ...FIELD_STYLES.slots,
    box: `${FIELD_STYLES.slots.box} cursor-default text-start focus-visible:outline-(length:--field-focus-width) data-popup-open:border-(--tone-text) group-data-invalid/field:data-popup-open:border-stop`,
    // As large as the text of the other fields where a finger points.
    input:
      "min-w-0 flex-1 truncate data-placeholder:text-muted pointer-coarse:text-base",
    icon: FIELD_ICON,
    popup: POPUP,
    list: POPUP_LIST,
    option: POPUP_ITEM,
  },
});

/** One choice of a `Select` or an `Autocomplete`. */
export interface SelectOption<Value> {
  /** The value that the form stores. */
  value: Value;
  /** The text that the person reads. */
  label: string;
  disabled?: boolean;
}

/** The props of `Select`. */
export interface SelectProps<Value, Multiple extends boolean = false>
  extends Omit<FieldProps, "classes">,
    Pick<
      BaseSelect.Root.Props<Value, Multiple>,
      | "value"
      | "defaultValue"
      | "multiple"
      | "name"
      | "readOnly"
      | "open"
      | "defaultOpen"
      | "onOpenChange"
    > {
  /** The choices, in display order. */
  options: ReadonlyArray<SelectOption<Value>>;
  /** The text of the empty field. */
  placeholder?: string;
  /** Names the field for a screen reader if it has no `label`. */
  "aria-label"?: string;
  /** Receives the event and the new value: an array with `multiple`. */
  onChange?: (
    event: Event,
    value: Parameters<
      NonNullable<BaseSelect.Root.Props<Value, Multiple>["onValueChange"]>
    >[0],
  ) => void;
  classes?: SlotClasses<FieldSlot | "icon" | "popup" | "list" | "option">;
}

/** A field where a person picks from a short list. Use `Autocomplete` for a long one. */
export default function Select<Value, Multiple extends boolean = false>(
  inProps: SelectProps<Value, Multiple>,
) {
  const {
    label,
    helperText,
    error = false,
    disabled = false,
    required = false,
    variant = "outlined",
    color = "primary",
    size = "medium",
    fullWidth = true,
    options,
    multiple,
    value,
    // TypeScript cannot link the check of `multiple` to the type `Multiple`, so this needs a cast.
    defaultValue = (multiple === true ? [] : null) as typeof value,
    placeholder = null,
    "aria-label": ariaLabel,
    onChange,
    className,
    classes,
    ...props
  } = useThemeProps("Select", inProps);
  const slot = useSlotClasses(
    "Select",
    styles,
    { className, classes },
    { variant, color, size, fullWidth, error, disabled },
  );
  const boxRef = useRef<HTMLButtonElement>(null);
  const [chosen, setChosen] = useFormValue(boxRef, value, defaultValue);
  return (
    <FieldFrame
      field={{ label, helperText, error, disabled, required }}
      slot={slot}
      name={props.name}
    >
      <BaseSelect.Root
        {...props}
        items={options}
        multiple={multiple}
        value={chosen}
        required={required}
        modal={false}
        onValueChange={(next, details) => {
          setChosen(next);
          onChange?.(details.event, next);
        }}
      >
        <SelectBox
          ref={boxRef}
          aria-label={ariaLabel}
          placeholder={placeholder}
          slot={slot}
        />
        <Options options={options} slot={slot} />
      </BaseSelect.Root>
    </FieldFrame>
  );
}

/** The box with the chosen text and the arrow. */
function SelectBox({
  placeholder,
  slot,
  ...props
}: Pick<BaseSelect.Trigger.Props, "ref" | "aria-label"> & {
  placeholder: string | null;
  slot: Readonly<Record<"box" | "input" | "icon", string>>;
}) {
  return (
    <BaseSelect.Trigger {...props} className={slot.box}>
      <BaseSelect.Value placeholder={placeholder} className={slot.input} />
      <BaseSelect.Icon className={slot.icon}>
        <ChevronDownIcon />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

/** The list of choices below the field. */
function Options({
  options,
  slot,
}: {
  options: ReadonlyArray<SelectOption<unknown>>;
  slot: Readonly<Record<"popup" | "list" | "option", string>>;
}) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        sideOffset={6}
        alignItemWithTrigger={false}
        className="z-50 outline-none"
      >
        <BaseSelect.Popup className={slot.popup}>
          <BaseSelect.List className={slot.list}>
            {options.map((option) => (
              <BaseSelect.Item
                key={getOptionKey(option)}
                value={option.value}
                disabled={option.disabled}
                className={slot.option}
              >
                <BaseSelect.ItemText className="min-w-0 flex-1">
                  {option.label}
                </BaseSelect.ItemText>
                <BaseSelect.ItemIndicator className="shrink-0 text-lg">
                  <CheckIcon />
                </BaseSelect.ItemIndicator>
              </BaseSelect.Item>
            ))}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}
