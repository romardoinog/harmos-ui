import { useState } from "react";

import FormulaInput from "../formulas/FormulaInput";
import { OUTLINED_FORMULA } from "./field-classes";
import { type EditorProps } from "./types";
import useEditText from "./use-edit-text";
import useFloatingPlace from "./use-floating-place";

/** Keeps a formula without the focus on one line, which the cell cuts. */
const CLOSED_CLASS =
  "h-full overflow-hidden **:whitespace-pre! *:*:px-[var(--cell-start)_var(--cell-end)]!";

/** The padding leaves room for the line of the field, so the text stays where the cell had it. */
const FLOATING_CLASS =
  "w-max rounded-2xl border border-accent bg-field-fill shadow-(--popup-shadow) has-aria-invalid:border-stop *:*:px-[calc(var(--cell-start)-var(--default-border-width))_calc(var(--cell-end)-var(--default-border-width))]!";

/** The editor of a column that can hold formulas. It also takes a plain text or a number. */
export default function FormulaEditor(props: EditorProps) {
  const { params, value, label, hasError, messageId, isCard, isFloating } =
    props;
  const { isSaving } = props;
  const { id, field, tabIndex, colDef } = params;
  const { text, changeText } = useEditText(props);
  const [initialText] = useState(text);
  const place = useFloatingPlace(params);

  let look = CLOSED_CLASS;
  if (isCard) look = OUTLINED_FORMULA;
  else if (isFloating) look = `${place.className} ${FLOATING_CLASS}`;
  const isFormula = typeof value === "string" && value.startsWith("=");
  // A number stays at the side where the cell shows it.
  if (!isCard && !isFormula && colDef.align === "end") look += " text-end";
  return (
    <FormulaInput
      aria-label={label}
      aria-describedby={messageId}
      aria-invalid={hasError || undefined}
      tabIndex={tabIndex}
      readOnly={isSaving}
      cell={{ id, field }}
      value={text}
      initialText={initialText}
      onChange={changeText}
      className={look}
      style={isFloating ? place.style : undefined}
    />
  );
}
