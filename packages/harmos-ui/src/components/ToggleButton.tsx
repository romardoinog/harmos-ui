import { Fragment, isValidElement } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";

import createStyles from "../theme/createStyles";
import { type Color, type Size, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { CONTROL_SIZES, FOCUS_RING } from "../utils/classes";

const buttonStyles = createStyles({
  slots: {
    root: `inline-flex items-center justify-center border border-(color:--color-control-edge,transparent) font-(weight:--label-weight) text-muted transition-colors hover:bg-ink/6 hover:text-ink data-pressed:bg-(--tone-text)/12 data-pressed:text-(--tone-text) data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:min-w-11 [&>svg]:shrink-0 ${FOCUS_RING}`,
  },
  variants: {
    size: {
      small: { root: CONTROL_SIZES.small },
      medium: { root: CONTROL_SIZES.medium },
      large: { root: CONTROL_SIZES.large },
    },
  },
  // The side padding and the border make a square around an icon of the size. If the one element is
  // a text after all, for example a translation, it still has room at its sides.
  compoundVariants: [
    {
      when: { iconOnly: true, size: "small" },
      classes: {
        root: "min-w-8 px-[calc(0.5rem-var(--default-border-width))]",
      },
    },
    {
      when: { iconOnly: true, size: "medium" },
      classes: {
        root: "min-w-10 px-[calc(0.6875rem-var(--default-border-width))]",
      },
    },
    {
      when: { iconOnly: true, size: "large" },
      classes: {
        root: "min-w-12 px-[calc(0.875rem-var(--default-border-width))]",
      },
    },
  ],
});

/** The props of `ToggleButton`. */
export interface ToggleButtonProps
  extends Styled<Omit<Toggle.Props<string>, "onPressedChange">, "root"> {
  color?: Color;
  size?: Size;
  /** Receives the event and the new state of a button outside a group. */
  onPressedChange?: (event: Event, pressed: boolean) => void;
}

/**
 * Says whether a toggle probably holds only an icon: one element, and a name for a screen reader,
 * as every icon button has.
 */
function isIconOnly({
  children,
  "aria-label": label,
  "aria-labelledby": labelledBy,
}: ToggleButtonProps): boolean {
  if (label == null && labelledBy == null) return false;
  return isValidElement(children) && children.type !== Fragment;
}

/** A button that stays pressed. In a `ToggleButtonGroup` it needs a `value`. */
export default function ToggleButton(inProps: ToggleButtonProps) {
  const {
    color = "primary",
    size = "medium",
    onPressedChange,
    className,
    classes,
    ...props
  } = useThemeProps("ToggleButton", inProps);
  const slot = useSlotClasses(
    "ToggleButton",
    buttonStyles,
    { className, classes },
    { color, size, iconOnly: isIconOnly(props) },
  );
  return (
    <Toggle
      data-size={size}
      {...props}
      onPressedChange={(pressed, details) =>
        onPressedChange?.(details.event, pressed)
      }
      className={slot.root}
    />
  );
}

const groupStyles = createStyles({
  slots: {
    // The corner of a button plus the padding and the border, so both curves run parallel.
    // The size switches a variable and not the corner, so that a `rounded-*` class of an app wins.
    root: "inline-flex w-fit max-w-full flex-wrap gap-1 rounded-[calc(var(--button-corner)+(0.25rem+var(--default-border-width))*var(--corner-scale,1))] border border-line p-1 [--button-corner:var(--radius-2xl)] has-[>[data-size=small]]:[--button-corner:var(--radius-xl)]",
  },
  variants: {
    orientation: { horizontal: {}, vertical: { root: "flex-col" } },
  },
});

/** With `exclusive` the value is one name or null. Without it, the value is a list of names. */
type ToggleButtonGroupValue =
  | {
      exclusive: true;
      value: string | null;
      onChange: (event: Event, value: string | null) => void;
    }
  | {
      exclusive?: false;
      value: ReadonlyArray<string>;
      onChange: (event: Event, value: ReadonlyArray<string>) => void;
    };

/** The props of `ToggleButtonGroup`. */
export type ToggleButtonGroupProps = ToggleButtonGroupValue &
  Styled<
    Omit<
      ToggleGroup.Props<string>,
      "value" | "defaultValue" | "onValueChange" | "multiple" | "onChange"
    >,
    "root"
  >;

/** A set of `ToggleButton`s that belong together, for example the views of a list. */
export function ToggleButtonGroup(inProps: ToggleButtonGroupProps) {
  const { className, classes, ...rest } = useThemeProps(
    "ToggleButtonGroup",
    inProps,
  );
  const { orientation = "horizontal" } = rest;
  const slot = useSlotClasses(
    "ToggleButtonGroup",
    groupStyles,
    { className, classes },
    { orientation },
  );
  if (rest.exclusive === true) {
    const { exclusive: _, value, onChange, ...props } = rest;
    return (
      <ToggleGroup
        {...props}
        value={value == null ? [] : [value]}
        onValueChange={(next, details) =>
          onChange(details.event, next[0] ?? null)
        }
        className={slot.root}
      />
    );
  }
  const { exclusive: _, value, onChange, ...props } = rest;
  return (
    <ToggleGroup
      {...props}
      multiple
      value={value}
      onValueChange={(next, details) => onChange(details.event, next)}
      className={slot.root}
    />
  );
}
