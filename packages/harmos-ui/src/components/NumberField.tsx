import { NumberField as BaseNumberField } from "@base-ui/react/number-field";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import {
  FIELD_STYLES,
  FieldFrame,
  type FieldProps,
  type FieldSlot,
} from "../utils/field";

import { MinusIcon, PlusIcon } from "../utils/icons";

const styles = createStyles({
  ...FIELD_STYLES,
  slots: {
    ...FIELD_STYLES.slots,
    input: `${FIELD_STYLES.slots.input} text-center tabular-nums`,
    // The negative margin keeps a small field as high as a small button if the border is thicker.
    step: "-my-0.5 grid size-7 shrink-0 place-items-center rounded-lg text-base text-muted hover:bg-ink/8 hover:text-ink data-disabled:opacity-40 pointer-coarse:size-10",
  },
});

/** The props of `NumberField`. */
export interface NumberFieldProps
  extends Omit<FieldProps, "classes">,
    Omit<
      BaseNumberField.Root.Props,
      keyof FieldProps | "onValueChange" | "onChange" | "render"
    > {
  placeholder?: string;
  /** The name of the button that lowers the number, for a screen reader. */
  decrementLabel?: string;
  /** The name of the button that raises the number, for a screen reader. */
  incrementLabel?: string;
  /** Receives the event and the number, or null for an empty field. */
  onChange?: (event: Event, value: number | null) => void;
  classes?: SlotClasses<FieldSlot | "step">;
}

/** A field for a number, with a button to lower it and one to raise it. */
export default function NumberField(inProps: NumberFieldProps) {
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
    placeholder,
    decrementLabel = "Decrease",
    incrementLabel = "Increase",
    "aria-label": ariaLabel,
    "aria-describedby": describedBy,
    onChange,
    className,
    classes,
    ...props
  } = useThemeProps("NumberField", inProps);
  const slot = useSlotClasses(
    "NumberField",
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
      <BaseNumberField.Root
        {...props}
        required={required}
        onValueChange={(value, details) => onChange?.(details.event, value)}
      >
        <BaseNumberField.Group className={slot.box}>
          <BaseNumberField.Decrement
            aria-label={decrementLabel}
            className={slot.step}
          >
            <MinusIcon />
          </BaseNumberField.Decrement>
          <BaseNumberField.Input
            aria-label={ariaLabel}
            aria-describedby={describedBy}
            placeholder={placeholder}
            className={slot.input}
          />
          <BaseNumberField.Increment
            aria-label={incrementLabel}
            className={slot.step}
          >
            <PlusIcon />
          </BaseNumberField.Increment>
        </BaseNumberField.Group>
      </BaseNumberField.Root>
    </FieldFrame>
  );
}
