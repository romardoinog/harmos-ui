import { useEffect } from "react";

import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import { getDraft } from "../../features/editing/utils/draft-state";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { type CellCoordinates } from "../../features/selection/types";
import isPickable from "../formulas/is-pickable";
import isSaving from "./is-saving";
import TextEditor from "./TextEditor";
import { type EditorProps } from "./types";
import { preloadFormulaEditor } from "./use-formula-editor-preload";

/** What a pointer does on a cell. Each of them can end an edit or open another one. */
const PRESSES = ["cellPointerDown", "cellClick", "cellDoubleClick"] as const;

const FIRST = { isFirst: true } as const;

/**
 * Whether a press on the cell `pressed` leaves the edit of the cell `owner` open. The formula
 * editor could write a reference there, but this field would save an unfinished formula.
 */
function isHeld(
  table: Table,
  owner: CellCoordinates,
  pressed: CellCoordinates,
): boolean {
  const { api, store } = table;
  const { id, field } = owner;
  if (store.getProps().formulaReferencePicking !== true) return false;
  // Without rows for the formulas, a click writes no reference in the formula editor either.
  if (!hasFormulaRows(table)) return false;
  const value = getDraft(table, id, field)?.value;
  if (typeof value !== "string" || !value.startsWith("=")) return false;
  // The formula editor takes no reference while its save runs, and the focus moves on after it.
  if (isSaving(table, owner)) return false;
  const cell = api.getCellElement(id, field);
  // In row mode each field of the row asks. Only the one with the focus would take a reference.
  if (cell?.contains(cell.ownerDocument.activeElement) !== true) return false;
  // A press on any other cell ends the edit in the formula editor too, for example on a group.
  if (!isPickable(table, owner, pressed)) return false;
  const row = api.getRow(id);
  const saved = api.getRowWithUpdatedValues(id);
  if (row == null || saved == null) return false;
  // An untouched formula ends on a click: its save would leave the row as it is.
  return Reflect.get(saved, field) !== Reflect.get(row, field);
}

/** Keeps the edit and the focus of a cell on a press that `isHeld` names. Returns the stop. */
function holdFormula(table: Table, cell: CellCoordinates): () => void {
  const { viewport } = table.elements;
  let isPressed = false;
  const forget = () => {
    isPressed = false;
  };
  // The focus moves with `mousedown`, and the field has to keep it.
  const keepFocus = (event: MouseEvent) => {
    if (isPressed) event.preventDefault();
  };
  // The capture phase runs before the press on a cell.
  viewport?.addEventListener("pointerdown", forget, true);
  viewport?.addEventListener("mousedown", keepFocus);
  const stops = PRESSES.map((name) =>
    table.events.subscribe(
      name,
      ({ params: { id, field }, event }) => {
        if (!isHeld(table, cell, { id, field })) return;
        event.defaultTablePrevented = true;
        isPressed = true;
      },
      FIRST,
    ),
  );
  return () => {
    viewport?.removeEventListener("pointerdown", forget, true);
    viewport?.removeEventListener("mousedown", keepFocus);
    for (const stop of stops) stop();
  };
}

/**
 * The field for a formula while the code of the formula editor is missing, for example after a
 * failed load. It has no list of functions and no colors, and a click on a cell writes no
 * reference. With `formulaReferencePicking`, such a click leaves a changed formula open and saves
 * nothing, so the person can finish it and press Enter.
 */
export default function PlainFormulaEditor(props: EditorProps) {
  const table = useTable();
  const { id, field } = props.params;
  // Asks again, for example after a failed load, so the next cell gets the formula editor.
  useEffect(() => {
    void preloadFormulaEditor();
  }, []);
  useEffect(() => holdFormula(table, { id, field }), [table, id, field]);
  return <TextEditor {...props} />;
}
