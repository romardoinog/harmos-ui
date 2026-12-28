import { useRef } from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";

import useFormValue from "../hooks/useFormValue";
import useKeptFocus from "../hooks/useKeptFocus";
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
    value,
    defaultValue = null,
    onChange,
    className,
    classes,
    ...props
  } = useThemeProps("NumberField", inProps);
  const overrides = { className, classes };
  const state = { variant, color, size, fullWidth, error, disabled };
  const slot = useSlotClasses("NumberField", styles, overrides, state);
  const field = { label, helperText, error, disabled, required };
  const boxRef = useRef<HTMLDivElement>(null);
  const keepFocus = useKeptFocus();
  const [current, setCurrent, resets] = useFormValue(
    boxRef,
    value,
    defaultValue,
    props.form,
  );
  return (
    // The key is on the whole field, because the frame holds the validation error.
    <FieldFrame key={resets} field={field} slot={slot} name={props.name}>
      <BaseNumberField.Root
        {...props}
        value={current}
        required={required}
        onValueChange={(next, details) => {
          setCurrent(next);
          onChange?.(details.event, next);
        }}
      >
        <BaseNumberField.Group ref={boxRef} className={slot.box}>
          <Step part="Decrement" label={decrementLabel} className={slot.step} />
          <BaseNumberField.Input
            ref={keepFocus}
            aria-label={ariaLabel}
            aria-describedby={describedBy}
            placeholder={placeholder}
            className={slot.input}
          />
          <Step part="Increment" label={incrementLabel} className={slot.step} />
        </BaseNumberField.Group>
      </BaseNumberField.Root>
    </FieldFrame>
  );
}

/** The button that lowers the number, or the one that raises it. */
function Step({
  part,
  label,
  className,
}: {
  part: "Decrement" | "Increment";
  label: string;
  className: string;
}) {
  const Button = BaseNumberField[part];
  return (
    <Button aria-label={label} className={className}>
      {part === "Decrement" ? <MinusIcon /> : <PlusIcon />}
    </Button>
  );
}
