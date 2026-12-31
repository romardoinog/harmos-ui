import TextField from "@romardoinog/harmos-ui/TextField";

import { type ColumnType } from "../../../types/column";
import useDebouncedText from "../use-debounced-text";
import { type ValueInputProps } from "./types";

const DAY_TEXT = /^\d{4}-\d{2}-\d{2}$/;

const MINUTE_MS = 60_000;

/** The kinds of the native input, for the column types that do not use `text`. */
const INPUT_TYPES: Readonly<Partial<Record<ColumnType, string>>> = {
  number: "number",
  date: "date",
  dateTime: "datetime-local",
};

/** Turns a date of the app into the text of a native input, in the time zone of the person. */
function toDateText(value: unknown, hasTime: boolean): string {
  let date: Date;
  if (value instanceof Date || typeof value === "number") {
    date = new Date(value);
  } else {
    const text = String(value);
    if (DAY_TEXT.test(text)) return hasTime ? `${text}T00:00` : text;
    date = new Date(text);
  }
  const time = date.getTime();
  if (Number.isNaN(time)) return "";
  // `toISOString` writes UTC, so the shift gives the local day and hour.
  const shifted = new Date(time - date.getTimezoneOffset() * MINUTE_MS);
  return shifted.toISOString().slice(0, hasTime ? 16 : 10);
}

function toText(value: unknown, type: ColumnType): string {
  if (value == null || value === "") return "";
  if (type === "date") return toDateText(value, false);
  if (type === "dateTime") return toDateText(value, true);
  return String(value);
}

function toValue(text: string, type: ColumnType): string | number | null {
  if (text.trim() === "") return null;
  if (type === "dateTime") {
    // The native input gives a local time without a zone, which a server cannot place.
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (type !== "number") return text;
  const number = Number(text);
  return Number.isNaN(number) ? null : number;
}

/** The field for a text, a number or a date. It applies the value a moment after the last key. */
export default function TextInput({
  column: { type },
  value,
  onChange,
  label,
  placeholder,
  disabled,
}: ValueInputProps) {
  const { text, changeText, applyPending } = useDebouncedText({
    value: toText(value, type),
    onApply: (typed) => onChange(toValue(typed, type)),
    normalize: (typed) => toText(toValue(typed, type), type),
  });
  const inputType = INPUT_TYPES[type] ?? "text";
  return (
    <TextField
      type={inputType}
      // Without it, the browser marks 1.5 as a wrong number.
      step={inputType === "number" ? "any" : undefined}
      size="small"
      aria-label={label}
      placeholder={placeholder}
      disabled={disabled}
      value={text}
      onChange={(event) => changeText(event.currentTarget.value)}
      // Otherwise the timer could still run after a click on "Remove all".
      onBlur={applyPending}
    />
  );
}
