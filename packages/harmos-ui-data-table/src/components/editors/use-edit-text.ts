import { useState } from "react";

import { useTable } from "../../core/table-context";
import { getDraft } from "../../features/editing/utils/draft-state";
import parseDateText from "../../features/selection/utils/parse-date-text";
import { type ColumnType } from "../../types/column";
import { type EditorProps } from "./types";

/** What a person typed, and the draft that the table made of it. */
interface TypedText {
  text: string;
  value: unknown;
}

const isDateType = (type: ColumnType) => type === "date" || type === "dateTime";

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** Writes a date in the form of the native inputs, in the time zone of the person. */
function printDate(date: Date, type: ColumnType) {
  if (Number.isNaN(date.getTime())) return "";
  const day = `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  if (type === "date") return day;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function printDraft(value: unknown, type: ColumnType) {
  if (value == null) return "";
  if (value instanceof Date) return printDate(value, type);
  // A native input takes no other text than its own form.
  if (isDateType(type) && !String(value).startsWith("=")) return "";
  return String(value);
}

function readText(text: string, type: ColumnType): unknown {
  if (!isDateType(type) || text.startsWith("=")) return text;
  return text === "" ? null : parseDateText(text);
}

/**
 * Returns the text of an editor and the function that changes it. The draft can be shorter than the
 * text, for example the number 1 for `1.0`, so the text stays until the draft changes elsewhere.
 */
export default function useEditText({
  params: { id, field, colDef },
  value,
}: Pick<EditorProps, "params" | "value">) {
  const table = useTable();
  const [typed, setTyped] = useState<TypedText | null>(null);
  const { type } = colDef;
  const isTyped = typed != null && Object.is(typed.value, value);
  return {
    text: isTyped ? typed.text : printDraft(value, type),
    changeText(text: string) {
      const next = { id, field, value: readText(text, type) };
      void table.api.setEditCellValue(next);
      setTyped({ text, value: getDraft(table, id, field)?.value });
    },
  };
}
