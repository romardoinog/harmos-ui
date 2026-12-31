import TextField from "@romardoinog/harmos-ui/TextField";

import { type ColumnType } from "../../types/column";
import FloatingFrame from "./FloatingFrame";
import { FILLING_FIELD, FLOATING_FIELD } from "./field-classes";
import { type EditorProps } from "./types";
import useEditText from "./use-edit-text";

const INPUT_TYPES: Readonly<Partial<Record<ColumnType, string>>> = {
  date: "date",
  dateTime: "datetime-local",
};

/** The last day of a native input. Without it, the browser takes six digits for the year. */
const MAX_DATES: Readonly<Partial<Record<ColumnType, string>>> = {
  date: "9999-12-31",
  dateTime: "9999-12-31T23:59",
};

/** A number stays at the side where the cell shows it. */
const FILLING_AT_END = { ...FILLING_FIELD, input: "text-end" } as const;

/**
 * The editor of a text, a number or a date. A number has a plain text field, because the number
 * keyboard of a phone has no minus sign.
 */
export default function TextEditor(props: EditorProps) {
  const { params, label, hasError, messageId, isSaving, isCard, isFloating } =
    props;
  const { value } = props;
  const { type, align } = params.colDef;
  const { text, changeText } = useEditText(props);
  const field = {
    "aria-label": label,
    "aria-describedby": messageId,
    autoComplete: "off",
    error: hasError,
    // A disabled field would lose the focus.
    readOnly: isSaving,
    tabIndex: params.tabIndex,
    value: text,
  };
  if (type === "longText") {
    const isOpen = isCard || isFloating;
    const look = isFloating ? FLOATING_FIELD : FILLING_FIELD;
    return (
      <FloatingFrame cell={params} isFloating={isFloating}>
        <TextField
          multiline
          minRows={isOpen ? 3 : 1}
          maxRows={isOpen ? 8 : 1}
          classes={isCard ? undefined : look}
          {...field}
          onChange={(event) => changeText(event.currentTarget.value)}
        />
      </FloatingFrame>
    );
  }
  const filling = align === "end" ? FILLING_AT_END : FILLING_FIELD;
  // This field also takes a formula while the formula editor has no code yet. A date field would
  // show no formula, so a formula gets the field for a text.
  const isFormula = typeof value === "string" && value.startsWith("=");
  const dateType = isFormula ? undefined : INPUT_TYPES[type];
  return (
    <TextField
      type={dateType ?? "text"}
      max={isFormula ? undefined : MAX_DATES[type]}
      variant={isCard ? "outlined" : "standard"}
      classes={isCard ? undefined : filling}
      {...field}
      onChange={(event) => changeText(event.currentTarget.value)}
    />
  );
}
