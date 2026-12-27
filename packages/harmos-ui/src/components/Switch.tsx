import { Switch as BaseSwitch } from "@base-ui/react/switch";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

/** A curve between a circle (1) and the squircle (2) of the baseline, which looks like a box on a part this small. */
const SOFT_SQUIRCLE = "[corner-shape:superellipse(1.4)]";

const styles = createStyles({
  slots: {
    // The invisible ::after makes the tap area 44px where a finger points.
    root: `relative inline-flex shrink-0 items-center bg-field p-0.5 transition-colors after:absolute after:-inset-3 data-checked:bg-(--tone) data-disabled:opacity-50 inset-ring-(length:--default-border-width) inset-ring-(color:--color-control-edge,transparent) ${SOFT_SQUIRCLE} ${FOCUS_RING}`,
    thumb: `aspect-square h-full bg-card shadow-sm transition-transform data-checked:bg-(--on-tone) motion-reduce:transition-none ${SOFT_SQUIRCLE}`,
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
    onChange,
    className,
    classes,
    ...props
  } = useThemeProps("Switch", inProps);
  const slot = useSlotClasses(
    "Switch",
    styles,
    { className, classes },
    { color, size },
  );
  return (
    <BaseSwitch.Root
      {...props}
      onCheckedChange={(checked, details) => onChange?.(details.event, checked)}
      className={slot.root}
    >
      <BaseSwitch.Thumb className={slot.thumb} />
    </BaseSwitch.Root>
  );
}
