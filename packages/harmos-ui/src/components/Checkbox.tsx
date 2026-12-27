import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

import { CheckIcon, MinusIcon } from "../utils/icons";

/** On a box this small, the full squircle looks like a square, so its sides curve a little more. */
const BOX_CURVE = "[corner-shape:superellipse(1.5)]";

const styles = createStyles({
  slots: {
    // The invisible ::after makes the tap area 44px where a finger points.
    root: `${BOX_CURVE} relative inline-grid shrink-0 place-items-center border-[length:max(1.5px,var(--default-border-width))] align-middle border-field bg-card text-(--on-tone) transition-colors after:absolute after:-inset-3 data-checked:border-(--tone) data-checked:bg-(--tone) data-disabled:opacity-50 data-indeterminate:border-(--tone) data-indeterminate:bg-(--tone) data-invalid:border-stop ${FOCUS_RING}`,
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
    onChange,
    className,
    classes,
    ...props
  } = useThemeProps("Checkbox", inProps);
  const slot = useSlotClasses(
    "Checkbox",
    styles,
    { className, classes },
    { color, size },
  );
  return (
    <BaseCheckbox.Root
      {...props}
      onCheckedChange={(checked, details) => onChange?.(details.event, checked)}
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
