import { type Table } from "../../core/table";
import { type TextSpan } from "../../features/formulas/nodes";
import {
  printAddress,
  printReference,
} from "../../features/formulas/utils/formula-text";
import selectFormulaDefinitions from "../../features/formulas/utils/select-formula-definitions";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { type CellCoordinates } from "../../features/selection/types";
import findReferences, { tokenizeDraft } from "./find-references";
import { type FormulaSession, type PickedReference } from "./formula-session";
import { getOpenCalls } from "./get-formula-help";

/** Where a click writes its reference. `isNew` means that it replaces no other one. */
export interface PickPlace extends TextSpan {
  isNew: boolean;
  /** Only a function takes a range. */
  isInCall: boolean;
}

/** Whether a value has to follow the text: after `=`, an operator, `(` or a comma. */
function needsValue(before: string, isA1: boolean) {
  // The last token is the end of the text.
  const last = tokenizeDraft(before, isA1)?.at(-2);
  if (last == null) return before.trimEnd() === "=";
  if (last.kind === "operator") return true;
  return last.kind === "sign" && last.sign !== ")";
}

/** Returns the part of the text that the person has changed since the start of the edit. */
function getTypedSpan({ text, initialText }: FormulaSession): TextSpan {
  const limit = Math.min(text.length, initialText.length);
  let start = 0;
  while (start < limit && text[start] === initialText[start]) start++;
  let same = 0;
  while (
    same < limit - start &&
    text.at(-1 - same) === initialText.at(-1 - same)
  ) {
    same++;
  }
  return { start, end: text.length - same };
}

/** Returns where a click on a cell writes into the open formula. Null if the click ends the edit. */
export function getPickPlace(
  table: Table,
  session: FormulaSession,
  picked: PickedReference | null,
): PickPlace | null {
  const { text, element } = session;
  const { selectionStart: from, selectionEnd: to } = element;
  if (!text.startsWith("=") || from < 1) return null;
  const { isA1 } = selectFormulaDefinitions(table);
  const getPlace = ({ start, end }: TextSpan, isNew: boolean) => {
    const calls = getOpenCalls(text.slice(0, start), isA1);
    return { start, end, isNew, isInCall: calls.some((name) => name !== "") };
  };
  if (picked?.text === text && picked.end === to) {
    return getPlace(picked, false);
  }
  const typed = getTypedSpan(session);
  for (const span of findReferences(text, isA1)) {
    const isSelected = span.start === from && span.end === to;
    const isTyped = span.start < typed.end && span.end > typed.start;
    const isAtCaret = from === to && span.start < to && span.end >= to;
    if (isSelected || (isAtCaret && isTyped)) return getPlace(span, false);
  }
  if (!needsValue(text.slice(0, from), isA1)) return null;
  return getPlace({ start: from, end: to }, true);
}

/** Whether a formula can read a cell that the person points at. */
export function isPickable(
  table: Table,
  { cell }: FormulaSession,
  { id, field }: CellCoordinates,
): boolean {
  const { api } = table;
  const isOwn = id === cell.id && field === cell.field;
  if (isOwn || api.getCellMode(id, field) === "edit") return false;
  if (api.getColumn(field)?.type === "actions") return false;
  const view = selectFormulaView(table);
  if (view.pinnedIds.has(id) || view.getRowPosition(id) == null) return false;
  return view.getColumnPosition(field) != null;
}

/** Writes the reference to one cell, or to the block between two cells. */
export function printPicked(
  table: Table,
  owner: CellCoordinates,
  from: CellCoordinates,
  to: CellCoordinates,
): string {
  const { isA1 } = selectFormulaDefinitions(table);
  const view = selectFormulaView(table);
  const getPosition = ({ id, field }: CellCoordinates) => ({
    column: view.getColumnPosition(field) ?? 1,
    row: view.getRowPosition(id) ?? 1,
  });
  const start = getPosition(from);
  const end = getPosition(to);
  const print = (position: { column: number; row: number }) =>
    printAddress({ ...position, isColumnFixed: false, isRowFixed: false });

  if (start.column === end.column && start.row === end.row) {
    const { id, field } = from;
    if (id === owner.id) return printReference({ kind: "field", field });
    if (isA1) return print(start);
    return printReference({
      kind: "cell",
      column: { by: "field", field },
      row: { by: "id", id },
    });
  }
  const first = {
    column: Math.min(start.column, end.column),
    row: Math.min(start.row, end.row),
  };
  const last = {
    column: Math.max(start.column, end.column),
    row: Math.max(start.row, end.row),
  };
  if (isA1) return `${print(first)}:${print(last)}`;
  return printReference({
    kind: "range",
    columnFrom: { by: "position", value: first.column },
    rowFrom: { by: "position", value: first.row },
    columnTo: { by: "position", value: last.column },
    rowTo: { by: "position", value: last.row },
  });
}
