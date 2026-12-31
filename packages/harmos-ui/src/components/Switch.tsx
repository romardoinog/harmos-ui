import { useRef } from "react";
import { Switch as BaseSwitch } from "@base-ui/react/switch";

import useFormValue from "../hooks/useFormValue";
import useSharedRef from "../hooks/useSharedRef";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING, OVERSHOOT, TOUCH_AREA } from "../utils/classes";

/** A curve between a circle (1) and the squircle (2) of the baseline, which looks like a box on a part this small. */
const SOFT_SQUIRCLE = "[corner-shape:superellipse(1.4)]";

const styles = createStyles({
  slots: {
    root: `relative inline-flex shrink-0 items-center bg-field p-0.5 transition-colors ${TOUCH_AREA} data-checked:bg-(--tone) data-disabled:opacity-50 inset-ring-(length:--default-border-width) inset-ring-(color:--color-control-edge,transparent) ${SOFT_SQUIRCLE} ${FOCUS_RING}`,
    thumb: `aspect-square h-full bg-card shadow-sm transition-transform ${OVERSHOOT} data-checked:bg-(--on-tone) motion-reduce:transition-none ${SOFT_SQUIRCLE}`,
  },
  variants: {
    // Each radius follows the theme. It reaches half the height only where the browser draws the
    // curve. With round corners, that would make a pill.
    size: {
      small: {
        root: "h-5 w-8 rounded-[calc(var(--radius-md)*1.25)]",
        thumb:
          "rounded-md data-checked:translate-x-3 rtl:data-checked:-translate-x-3",
      },
      medium: {
        root: "h-6 w-10 rounded-[calc(var(--radius-lg)*1.25)]",
        thumb:
          "rounded-[calc(var(--radius-md)*1.25)] data-checked:translate-x-4 rtl:data-checked:-translate-x-4",
      },
    },
  },
});

/** The props of `Switch`. */
export interface SwitchProps
  extends Styled<
    Omit<BaseSwitch.Root.Props, "onCheckedChange" | "onChange">,
    "root" | "thumb"
  > {
  color?: Color;
  size?: "small" | "medium";
  /** Receives the event and the new state. */
  onChange?: (event: Event, checked: boolean) => void;
}

/** Turns one setting on or off at once. Put it in a `FormControlLabel` to give it a text. */
export default function Switch(inProps: SwitchProps) {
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
  } = useThemeProps("Switch", inProps);
  const slot = useSlotClasses(
    "Switch",
    styles,
    { className, classes },
    { color, size },
  );
  const trackRef = useRef<HTMLElement>(null);
  const setTrack = useSharedRef(trackRef, ref);
  const [isChecked, setChecked] = useFormValue(
    trackRef,
    checked,
    defaultChecked,
    props.form,
  );
  return (
    <BaseSwitch.Root
      {...props}
      ref={setTrack}
      checked={isChecked}
      onCheckedChange={(next, details) => {
        setChecked(next);
        onChange?.(details.event, next);
      }}
      className={slot.root}
    >
      <BaseSwitch.Thumb className={slot.thumb} />
    </BaseSwitch.Root>
  );
}
