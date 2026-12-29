import { type ReactNode } from "react";
import { Field } from "@base-ui/react/field";

import { type Color, type Size, type SlotClasses } from "../theme/types";
import { CONTROL_SIZES } from "./classes";

/** The inner parts that every field has. */
export type FieldSlot = "root" | "label" | "box" | "input" | "helperText";

/** The props that `TextField`, `NumberField`, `Select` and `Autocomplete` share. */
export interface FieldProps {
  label?: ReactNode;
  /** A short text below the field. With `error`, it says what is wrong. */
  helperText?: ReactNode;
  error?: boolean;
  disabled?: boolean;
  required?: boolean;
  variant?: "outlined" | "filled" | "standard";
  color?: Color;
  size?: Size;
  /** Makes the field as wide as its parent. It is true by default. */
  fullWidth?: boolean;
  className?: string;
  /** Classes per inner part. `box` is the frame around the input. */
  classes?: SlotClasses<FieldSlot>;
}

/** A small icon button inside the box of a field, for example the one that empties it. */
export const FIELD_ACTION =
  "grid size-6 shrink-0 place-items-center rounded-lg text-(length:--control-icon) text-muted hover:bg-ink/8 hover:text-ink pointer-coarse:size-9";

/** The icon at the end of a field that opens a list or a calendar. */
export const FIELD_ICON = "shrink-0 text-(length:--control-icon) text-muted";

/** The style options that the fields share. The error state comes from the field root. */
export const FIELD_STYLES = {
  slots: {
    root: "group/field flex min-w-0 flex-col gap-0.5 data-disabled:opacity-60",
    // The corner of the box is a curve. The 6px of the label and of the help text put their first
    // letter above the middle of that curve, so the text does not hang over the cut corner.
    label: "w-fit px-1.5 text-sm font-(weight:--label-weight)",
    box: "relative flex w-full min-w-0 items-center text-ink transition-colors outline-(--focus-color,var(--tone-text)) focus-within:border-(--tone-text) group-data-invalid/field:border-stop group-data-invalid/field:outline-stop group-data-invalid/field:focus-within:border-stop [&>svg]:shrink-0",
    // 16px text where a finger points: iOS zooms into a field with smaller text.
    input:
      "w-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted pointer-coarse:text-base",
    helperText: "px-1.5 text-xs text-muted data-invalid:text-stop",
  },
  variants: {
    variant: {
      outlined: {
        box: "border border-field bg-field-fill shadow-(--control-shadow) focus-within:outline-(length:--field-focus-width)",
      },
      filled: {
        box: "border border-(color:--color-control-edge,transparent) bg-ink/6 shadow-(--control-shadow) focus-within:outline-(length:--field-focus-width)",
      },
      standard: { box: "border-b border-field focus-within:border-b-2" },
    },
    // The side padding of the box replaces the wider one of `CONTROL_SIZES`, because it comes later.
    // The vertical padding of the input is 4px and 8px at the default border. A thicker border takes
    // its room from that padding, so a field stays as high as a button of its size.
    size: {
      small: {
        box: `${CONTROL_SIZES.small} px-2.5`,
        input: "py-[calc(0.3125rem-var(--default-border-width))]",
      },
      medium: {
        box: `${CONTROL_SIZES.medium} px-3.5`,
        input: "py-[calc(0.5625rem-var(--default-border-width))]",
      },
      large: { box: `${CONTROL_SIZES.large} px-4.5`, input: "py-2.5" },
    },
    fullWidth: { true: { root: "w-full" }, false: { root: "w-60 max-w-full" } },
  },
  // It has only a line below, and a corner would bend the ends of that line. The label, the text
  // and the help text all start where the line starts.
  compoundVariants: [
    {
      when: { variant: "standard" },
      classes: { box: "rounded-none px-0", label: "px-0", helperText: "px-0" },
    },
  ],
} as const;

/** The label, the help text and the error state around the input of a field. */
export function FieldFrame({
  field,
  slot,
  name,
  children,
}: {
  field: Pick<
    FieldProps,
    "label" | "helperText" | "error" | "disabled" | "required"
  >;
  slot: Readonly<Record<FieldSlot, string>>;
  name?: string;
  children: ReactNode;
}) {
  return (
    <Field.Root
      name={name}
      invalid={field.error === true}
      disabled={field.disabled}
      className={slot.root}
    >
      {field.label == null ? null : (
        <Field.Label className={slot.label}>
          {field.label}
          {field.required === true ? <span aria-hidden="true"> *</span> : null}
        </Field.Label>
      )}
      {children}
      {field.helperText == null ? null : (
        <Field.Description className={slot.helperText}>
          {field.helperText}
        </Field.Description>
      )}
    </Field.Root>
  );
}
