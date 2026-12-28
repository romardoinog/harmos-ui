import { useRef } from "react";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";

import useFormValue from "../hooks/useFormValue";
import useSharedRef from "../hooks/useSharedRef";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING, TOUCH_AREA } from "../utils/classes";

import { CheckIcon, MinusIcon } from "../utils/icons";

/** On a box this small, the full squircle looks like a square, so its sides curve a little more. */
const BOX_CURVE = "[corner-shape:superellipse(1.5)]";

const styles = createStyles({
  slots: {
    root: `${BOX_CURVE} relative inline-grid shrink-0 place-items-center border-[length:max(1.5px,var(--default-border-width))] align-middle border-field bg-card text-(--on-tone) transition-colors ${TOUCH_AREA} data-checked:border-(--tone) data-checked:bg-(--tone) data-disabled:opacity-50 data-indeterminate:border-(--tone) data-indeterminate:bg-(--tone) data-invalid:border-stop ${FOCUS_RING}`,
    indicator: "grid place-items-center data-unchecked:hidden",
  },
  variants: {
    size: {
      small: { root: "size-4 rounded-md text-xs" },
      medium: { root: "size-5 rounded-[calc(var(--radius-md)*1.2)] text-sm" },
      large: { root: "size-6 rounded-lg text-base" },
    },
  },
});

/** The props of `Checkbox`. */
export interface CheckboxProps
  extends Styled<
    Omit<BaseCheckbox.Root.Props, "onCheckedChange" | "onChange">,
    "root" | "indicator"
  > {
  color?: Color;
  size?: "small" | "medium" | "large";
  /** Receives the event and the new state. */
  onChange?: (event: Event, checked: boolean) => void;
}

/** A box that a person ticks. Put it in a `FormControlLabel` to give it a text. */
export default function Checkbox(inProps: CheckboxProps) {
  const {
    color = "primary",
    size = "medium",
    checked,
    defaultChecked = false,
    onChange,
    className,
    classes,
    ref,
    ...props
  } = useThemeProps("Checkbox", inProps);
  const slot = useSlotClasses(
    "Checkbox",
    styles,
    { className, classes },
    { color, size },
  );
  const boxRef = useRef<HTMLElement>(null);
  const setBox = useSharedRef(boxRef, ref);
  const [isChecked, setChecked] = useFormValue(
    boxRef,
    checked,
    defaultChecked,
    props.form,
  );
  return (
    <BaseCheckbox.Root
      {...props}
      ref={setBox}
      checked={isChecked}
      onCheckedChange={(next, details) => {
        setChecked(next);
        onChange?.(details.event, next);
      }}
      className={slot.root}
    >
      <BaseCheckbox.Indicator className={slot.indicator}>
        {props.indeterminate === true ? (
          <MinusIcon strokeWidth={3} />
        ) : (
          <CheckIcon strokeWidth={3} />
        )}
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
