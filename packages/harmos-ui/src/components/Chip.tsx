import { type ComponentProps, type ReactElement, type ReactNode } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type ControlSize, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";
import toShortSize from "../utils/toShortSize";

import { CloseIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "inline-flex max-w-full items-center border border-transparent font-(weight:--label-weight) whitespace-nowrap",
    label: `inline-flex min-w-0 items-center gap-1.5 self-stretch [&>svg]:shrink-0 ${FOCUS_RING}`,
    // Where a finger points, an invisible box makes the target larger than the visible button.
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
    // The cross stands in a larger button. The end margin of that button is the side padding of
    // the label minus the room around the cross, so the cross is as far from the edge as an icon
    // at the start.
    size: {
      xs: {
        root: "h-5 rounded-md text-[0.6875rem]/4",
        label: "rounded-md px-1.5 [&>svg:not([class*='size-'])]:size-3",
        // The button is 4px smaller than at the other sizes, so its touch box reaches 2px further
        // on each side. The box stays 36px wide and 44px high.
        delete:
          "size-4 me-1 text-xs pointer-coarse:after:-inset-x-2.5 pointer-coarse:after:-inset-y-3.5",
      },
      sm: {
        root: "h-6 rounded-lg text-xs",
        label: "rounded-lg px-2 [&>svg:not([class*='size-'])]:size-3.5",
        delete: "me-1.25 text-sm",
      },
      md: {
        root: "h-8 rounded-xl text-sm",
        label: "rounded-xl px-3 [&>svg:not([class*='size-'])]:size-4",
        delete: "me-2.5 text-base",
      },
      lg: {
        root: "h-10 rounded-2xl text-base",
        label: "rounded-2xl px-4 [&>svg:not([class*='size-'])]:size-4.5",
        delete: "size-6 me-3.25 text-lg",
      },
    },
    clickable: {
      true: { root: "hover:brightness-95 pointer-coarse:min-h-11" },
    },
    disabled: { true: { root: "pointer-events-none opacity-50" } },
  },
  // The room around the cross already separates it from the text, so the label before it needs
  // only a small end padding.
  compoundVariants: [
    { when: { size: "xs", deletable: true }, classes: { label: "pe-0.5" } },
    { when: { size: "sm", deletable: true }, classes: { label: "pe-0.75" } },
    { when: { size: "md", deletable: true }, classes: { label: "pe-1" } },
    { when: { size: "lg", deletable: true }, classes: { label: "pe-1.25" } },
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
  size?: ControlSize;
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
      size: toShortSize(size),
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
