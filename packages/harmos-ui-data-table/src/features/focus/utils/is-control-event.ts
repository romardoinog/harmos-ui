import { type KeyboardEvent, type MouseEvent } from "react";

const TEXT_FIELD =
  "input:not([type=button], [type=checkbox], [type=radio], [type=submit]), textarea, select, [contenteditable=true]";

const CONTROL = `${TEXT_FIELD}, a[href], button, input, label, [role=button], [role=checkbox], [role=combobox], [role=menuitem], [role=radio], [role=switch]`;

/** Whether the event starts in an element of this kind, inside of the cell or the row. */
function isInside(
  { target, currentTarget }: KeyboardEvent | MouseEvent,
  selector: string,
) {
  if (!(target instanceof Element)) return false;
  const control = target.closest(selector);
  return (
    control != null &&
    control !== currentTarget &&
    currentTarget.contains(control)
  );
}

/** Whether a click is meant for a button, a link or a field, and not for the row around it. */
export function isControlClick(event: MouseEvent): boolean {
  return isInside(event, CONTROL);
}

/**
 * Whether a key press belongs to a control in the cell. A text field needs every key except Tab,
 * and the other controls need only Enter and the space key.
 */
export function isControlKey(event: KeyboardEvent): boolean {
  if (event.key === "Tab") return false;
  if (isInside(event, TEXT_FIELD)) return true;
  if (event.key !== "Enter" && event.key !== " ") return false;
  return isInside(event, CONTROL);
}
