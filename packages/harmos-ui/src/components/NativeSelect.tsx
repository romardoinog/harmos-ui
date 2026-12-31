import { type ComponentProps, type FocusEventHandler, type Ref } from "react";
import { Field } from "@base-ui/react/field";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import {
  FIELD_ICON,
  FIELD_STYLES,
  FieldFrame,
  type FieldProps,
  type FieldSlot,
} from "../utils/field";
import { type SelectOption } from "./Select";

import { ChevronDownIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    ...FIELD_STYLES.slots,
    // The browser draws the list, and it takes the colours of each option from here.
    input: `${FIELD_STYLES.slots.input} cursor-default appearance-none self-stretch truncate rounded-[inherit] has-[option[value='']:checked]:text-muted [&>option]:bg-card [&>option]:text-ink`,
    icon: `pointer-events-none absolute ${FIELD_ICON}`,
  },
  variants: {
    ...FIELD_STYLES.variants,
    // The space at the sides is in the select, so a press on the edge or the arrow opens the list.
    size: {
      small: {
        box: `${FIELD_STYLES.variants.size.small.box} px-0`,
        input: `${FIELD_STYLES.variants.size.small.input} ps-2.5 pe-8`,
        icon: "end-2.5",
      },
      medium: {
        box: `${FIELD_STYLES.variants.size.medium.box} px-0`,
        input: `${FIELD_STYLES.variants.size.medium.input} ps-3.5 pe-10`,
        icon: "end-3.5",
      },
      large: {
        box: `${FIELD_STYLES.variants.size.large.box} px-0`,
        input: `${FIELD_STYLES.variants.size.large.input} ps-4.5 pe-11.5`,
        icon: "end-4.5",
      },
    },
  },
  compoundVariants: [
    ...FIELD_STYLES.compoundVariants,
    {
      when: { variant: "standard" },
      classes: { input: "ps-0 pe-7", icon: "end-0" },
    },
  ],
});

/** The props of `NativeSelect`. */
export interface NativeSelectProps extends Omit<FieldProps, "classes"> {
  /** The choices, in display order. */
  options: ReadonlyArray<SelectOption<string>>;
  value?: string;
  defaultValue?: string;
  /** The text of a first option with an empty value. */
  placeholder?: string;
  name?: string;
  id?: string;
  ref?: Ref<HTMLSelectElement>;
  /** Names the field for a screen reader if it has no `label`. */
  "aria-label"?: string;
  "aria-describedby"?: string;
  /** Receives the event and the chosen value. */
  onChange?: (event: Event, value: string) => void;
  onBlur?: FocusEventHandler<HTMLSelectElement>;
  classes?: SlotClasses<FieldSlot | "icon">;
}

/** A field with the select list of the browser. A phone shows its own picker for it. */
export default function NativeSelect(inProps: NativeSelectProps) {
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
    placeholder = null,
    id,
    ref,
    "aria-describedby": describedBy,
    onChange,
    onBlur,
    className,
    classes,
    ...props
  } = useThemeProps("NativeSelect", inProps);
  const slot = useSlotClasses(
    "NativeSelect",
    styles,
    { className, classes },
    { variant, color, size, fullWidth, error, disabled },
  );
  return (
    <FieldFrame
      field={{ label, helperText, error, disabled, required }}
      slot={slot}
      name={props.name}
    >
      <div className={slot.box}>
        <Field.Control
          {...props}
          // `Field.Control` links the id to the label and adds the help text to the description.
          id={id}
          aria-describedby={describedBy}
          required={required}
          onValueChange={(value, details) => onChange?.(details.event, value)}
          className={slot.input}
          render={
            // `Field.Control` has no `select` types for `ref` and `onBlur`, but it merges these two.
            <OptionList
              ref={ref}
              onBlur={onBlur}
              options={options}
              placeholder={placeholder}
            />
          }
        />
        <span className={slot.icon}>
          <ChevronDownIcon />
        </span>
      </div>
    </FieldFrame>
  );
}

/** The `select` with its options. `Field.Control` gives it the value and the ids. */
function OptionList({
  options,
  placeholder,
  ...props
}: ComponentProps<"select"> & {
  options: ReadonlyArray<SelectOption<string>>;
  placeholder: string | null;
}) {
  return (
    <select {...props}>
      {placeholder == null ? null : <option value="">{placeholder}</option>}
      {options.map(({ value, label, disabled }) => (
        <option key={value} value={value} disabled={disabled}>
          {label}
        </option>
      ))}
    </select>
  );
}
