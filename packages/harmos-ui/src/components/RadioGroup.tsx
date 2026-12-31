import { useRef } from "react";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";

import useFormValue from "../hooks/useFormValue";
import useSharedRef from "../hooks/useSharedRef";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING, TOUCH_AREA } from "../utils/classes";

const groupStyles = createStyles({
  slots: { root: "flex gap-1" },
  variants: {
    row: {
      true: { root: "flex-row flex-wrap gap-x-5" },
      false: { root: "flex-col" },
    },
  },
});

/** The props of `RadioGroup`. */
export interface RadioGroupProps
  extends Styled<
    Omit<BaseRadioGroup.Props<string>, "onValueChange" | "onChange">,
    "root"
  > {
  /** Puts the choices in a row. */
  row?: boolean;
  /** Receives the event and the chosen value. */
  onChange?: (event: Event, value: string) => void;
}

/** A set of `Radio` buttons where a person picks one. */
export default function RadioGroup(inProps: RadioGroupProps) {
  const {
    row = false,
    value,
    defaultValue,
    onChange,
    className,
    classes,
    ref,
    ...props
  } = useThemeProps("RadioGroup", inProps);
  const slot = useSlotClasses(
    "RadioGroup",
    groupStyles,
    { className, classes },
    { row },
  );
  const groupRef = useRef<HTMLDivElement>(null);
  const setGroup = useSharedRef(groupRef, ref);
  const [chosen, setChosen] = useFormValue<string | null>(
    groupRef,
    value,
    defaultValue ?? null,
    props.form,
  );
  return (
    <BaseRadioGroup<string | null>
      {...props}
      ref={setGroup}
      value={chosen}
      onValueChange={(next, details) => {
        if (next == null) return;
        setChosen(next);
        onChange?.(details.event, next);
      }}
      className={slot.root}
    />
  );
}

const radioStyles = createStyles({
  slots: {
    root: `circle relative inline-grid shrink-0 place-items-center border-[length:max(1.5px,var(--default-border-width))] border-field bg-card transition-colors ${TOUCH_AREA} data-checked:border-(--tone) data-checked:bg-(--tone) data-disabled:opacity-50 data-invalid:border-stop ${FOCUS_RING}`,
    indicator: "circle size-2/5 bg-(--on-tone) data-unchecked:hidden",
  },
  variants: {
    size: {
      small: { root: "size-4" },
      medium: { root: "size-5" },
      large: { root: "size-6" },
    },
  },
});

/** The props of `Radio`. */
export interface RadioProps
  extends Styled<BaseRadio.Root.Props<string>, "root" | "indicator"> {
  color?: Color;
  size?: "small" | "medium" | "large";
}

/** One choice of a `RadioGroup`. Put it in a `FormControlLabel` to give it a text. */
export function Radio(inProps: RadioProps) {
  const {
    color = "primary",
    size = "medium",
    className,
    classes,
    ...props
  } = useThemeProps("Radio", inProps);
  const slot = useSlotClasses(
    "Radio",
    radioStyles,
    { className, classes },
    { color, size },
  );
  return (
    <BaseRadio.Root {...props} className={slot.root}>
      <BaseRadio.Indicator className={slot.indicator} />
    </BaseRadio.Root>
  );
}
