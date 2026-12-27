/** The look of a field that fills its cell. The cell has the outline, so the field has no line. */
export const FILLING_FIELD = {
  root: "h-full",
  box: "min-h-0 flex-auto rounded-none border-0 bg-transparent px-[var(--cell-start)_var(--cell-end)] shadow-none focus-within:border-0 pointer-coarse:min-h-0",
} as const;

/**
 * The look of a formula field between other fields, in a card or a dialog. With one line, it is as
 * high as a `TextField`. It grows to five lines.
 */
export const OUTLINED_FORMULA =
  "max-h-[calc(5lh+1.25rem)] rounded-2xl border border-field bg-field-fill shadow-(--control-shadow) outline-(--focus-color,var(--color-accent)) focus-within:border-accent focus-within:outline-(length:--field-focus-width) has-aria-invalid:border-stop has-aria-invalid:outline-stop *:*:px-4! *:*:py-[calc(0.625rem-var(--default-border-width))]!";

/** The look of a field that covers its cell and grows. `FloatingFrame` gives it its place. */
export const FLOATING_FIELD = {
  root: "w-full",
  // The padding leaves room for the line of the field, so the text stays where the cell had it.
  box: "min-h-0 flex-auto rounded-2xl border-accent bg-field-fill px-[calc(var(--cell-start)-var(--default-border-width))_calc(var(--cell-end)-var(--default-border-width))] shadow-(--popup-shadow)",
} as const;
