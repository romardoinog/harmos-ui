import { type ComponentProps, type ReactElement, type ReactNode } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";

import { CloseIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "inline-flex max-w-full items-center border border-transparent font-(weight:--label-weight) whitespace-nowrap",
    label: `inline-flex min-w-0 items-center gap-1.5 self-stretch [&>svg]:shrink-0 ${FOCUS_RING}`,
    // Where a finger points, an invisible box makes the target larger than the 20px of the cross.
    delete: `relative pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3 grid size-5 shrink-0 place-items-center rounded-md hover:bg-ink/14 ${FOCUS_RING}`,
  },
  variants: {
    variant: {
      // The tint is light, so ink text stays readable on every tone.
      soft: {
        root: "border-(color:--color-control-edge,transparent) bg-(--tone-text)/14 text-ink",
      },
      filled: {
        root: "border-(color:--color-control-edge,transparent) bg-(--tone) text-(--on-tone)",
      },
      outlined: {
        root: "border-(color:--color-control-edge,color-mix(in_oklab,var(--tone-text)_50%,transparent)) text-(--tone-text)",
      },
    },
    size: {
      small: {
        root: "h-6 rounded-lg text-xs",
        label: "rounded-lg px-2 [&>svg:not([class*='size-'])]:size-3.5",
        delete: "me-1.25 text-sm",
      },
      medium: {
        root: "h-8 rounded-xl text-sm",
        label: "rounded-xl px-3 [&>svg:not([class*='size-'])]:size-4",
        delete: "me-2.5 text-base",
      },
    },
    clickable: {
      true: { root: "hover:brightness-95 pointer-coarse:min-h-11" },
    },
    disabled: { true: { root: "pointer-events-none opacity-50" } },
  },
  // The cross stands inside a larger button. With that room, it has the same space on both
  // sides as an icon at the start.
  compoundVariants: [
    { when: { size: "small", deletable: true }, classes: { label: "pe-0.75" } },
    { when: { size: "medium", deletable: true }, classes: { label: "pe-1" } },
  ],
});

/** The props of `Chip`. */
export interface ChipProps
  extends Styled<
    Omit<ComponentProps<"span">, "onClick" | "children">,
    "root" | "label" | "delete"
  > {
  label: ReactNode;
  /** Shown before the text, for example an icon or a small `Avatar`. */
  icon?: ReactElement | null;
  variant?: "soft" | "filled" | "outlined";
  color?: Color;
  size?: "small" | "medium";
  disabled?: boolean;
  /** Turns the chip into a button. */
  onClick?: (() => void) | null;
  /** Adds a button that removes the chip. */
  onDelete?: (() => void) | null;
  /** The name of that button for a screen reader. */
  deleteLabel?: string;
}

/** A short word for a state, a filter or a chosen item. */
export default function Chip(inProps: ChipProps) {
  const {
    label,
    icon = null,
    variant = "soft",
    color = "secondary",
    size = "medium",
    disabled = false,
    onClick = null,
    onDelete = null,
    deleteLabel = "Remove",
    className,
    classes,
    ...props
  } = useThemeProps("Chip", inProps);
  const slot = useSlotClasses(
    "Chip",
    styles,
    { className, classes },
    {
      variant,
      color,
      size,
      disabled,
      clickable: onClick != null,
      deletable: onDelete != null,
    },
  );
  const content = (
    <>
      {icon}
      <span className="truncate">{label}</span>
    </>
  );
  return (
    <span {...props} className={slot.root}>
      {onClick == null ? (
        <span className={slot.label}>{content}</span>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={slot.label}
        >
          {content}
        </button>
      )}
      {onDelete == null ? null : (
        <button
          type="button"
          disabled={disabled}
          aria-label={deleteLabel}
          onClick={onDelete}
          className={slot.delete}
        >
          <CloseIcon />
        </button>
      )}
    </span>
  );
}
