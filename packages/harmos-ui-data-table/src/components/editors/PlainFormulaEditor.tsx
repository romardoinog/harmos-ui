import { useEffect } from "react";

import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import { getDraft } from "../../features/editing/utils/draft-state";
import { getValueToSave } from "../../features/editing/utils/entered-values";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { type CellCoordinates } from "../../features/selection/types";
import TextEditor from "./TextEditor";
import { type EditorProps } from "./types";
import { preloadFormulaEditor } from "./use-formula-editor-preload";

/** What a pointer does on a cell. Each of them can end an edit or open another one. */
const PRESSES = ["cellPointerDown", "cellClick", "cellDoubleClick"] as const;

const FIRST = { isFirst: true } as const;

/**
 * Whether a press on another cell leaves the edit of this cell open. The formula editor would
 * write a reference there, or replace a typed name. This field can do neither, and the end of
 * the edit would save a formula that the person has not finished.
 */
function isHeld(table: Table, { id, field }: CellCoordinates): boolean {
  const { api, store } = table;
  if (store.getProps().formulaReferencePicking !== true) return false;
  // Without rows for the formulas, a click writes no reference in the formula editor either.
  if (!hasFormulaRows(table)) return false;
  const value = getDraft(table, id, field)?.value;
  if (typeof value !== "string" || !value.startsWith("=")) return false;
  const cell = api.getCellElement(id, field);
  // In row mode each field of the row asks. Only the one with the focus would take a reference.
  if (cell?.contains(cell.ownerDocument.activeElement) !== true) return false;
  const column = api.getColumn(field);
  const row = api.getRow(id);
  if (column == null || row == null) return false;
  // An unchanged formula ends on a click, as in the formula editor: the row keeps its text.
  return getValueToSave(table, id, column, value) !== Reflect.get(row, field);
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
      ({ params, event }) => {
        // A press inside of the edit goes on, and so does one on a button of the row.
        if (params.cellMode === "edit" || params.colDef.type === "actions") {
          return;
        }
        if (!isHeld(table, cell)) return;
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
