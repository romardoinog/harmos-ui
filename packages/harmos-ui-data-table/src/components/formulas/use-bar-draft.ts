import { type FocusEvent, type KeyboardEvent, useRef, useState } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import getFocusGrid from "../../features/focus/utils/get-focus-grid";
import { type CellCoordinates } from "../../features/selection/types";
import useLabels from "../shell/use-labels";
import { getBarText, saveBarText } from "./bar-text";

/** A text that is not saved yet. It keeps its cell, also after the focus went on. */
interface BarDraft {
  cell: CellCoordinates;
  text: string;
  error: string | null;
}

/** A text without a change counts as saved, and the app hears nothing of it. */
const UNCHANGED = { isSaved: true, error: null };

const isSameCell = (a: CellCoordinates | null, b: CellCoordinates | null) =>
  a?.id === b?.id && a?.field === b?.field;

/** Gives the focus to the cell below, or to the next one in the row. At the end it stays. */
function focusNext(table: Table, { id, field }: CellCoordinates, key: string) {
  const { rowIds, fields } = getFocusGrid(table);
  let nextId = id;
  let nextField = field;
  if (key === "Enter") nextId = rowIds[rowIds.indexOf(id) + 1] ?? id;
  else nextField = fields[fields.indexOf(field) + 1] ?? field;
  table.api.setCellFocus(nextId, nextField);
}

/** Holds the draft and saves it once. Without a success, the text stays in the bar. */
function useDraft() {
  const table = useTable();
  const { unfitValue } = useLabels();
  const [draft, setDraft] = useState<BarDraft | null>(null);
  const [savingDraft, setSavingDraft] = useState<BarDraft | null>(null);
  // The draft that a save or Escape has taken. The blur that follows must not save it again.
  const handled = useRef<BarDraft | null>(null);

  function remove(removed: BarDraft) {
    setDraft((latest) => (latest === removed ? null : latest));
  }

  /** Resolves with false if the text stays in the bar. */
  async function save(current: BarDraft): Promise<boolean> {
    if (handled.current === current) return false;
    handled.current = current;
    setSavingDraft(current);
    const { cell, text } = current;
    const isSame = text === getBarText(table, cell);
    const { isSaved, error } = isSame
      ? UNCHANGED
      : await saveBarText(table, cell, text, unfitValue);
    setSavingDraft((latest) => (latest === current ? null : latest));
    if (isSaved) {
      remove(current);
      return true;
    }
    // The draft of another cell can be the handled one by now.
    if (handled.current === current) handled.current = null;
    setDraft((latest) => (latest === current ? { ...latest, error } : latest));
    return false;
  }

  return {
    draft,
    setDraft,
    isSaving: draft != null && draft === savingDraft,
    save,
    cancel(canceled: BarDraft) {
      handled.current = canceled;
      remove(canceled);
    },
  };
}

/** The text of the formula bar for a cell in view mode, and the keys that save it. */
export default function useBarDraft(cell: CellCoordinates | null) {
  const table = useTable();
  const { draft, setDraft, isSaving, save, cancel } = useDraft();
  const savedText = useTableValue((source) => getBarText(source, cell));
  const isShown = draft != null && isSameCell(draft.cell, cell);

  async function saveAndMove(key: string, bar: Element) {
    if (cell == null) return;
    const isSaved = draft == null || !isShown || (await save(draft));
    const { focused } = table.store.getState();
    const isSameFocus = focused?.kind === "cell" && isSameCell(focused, cell);
    // During a slow save, the person can go on to another cell or another part of the page.
    const isStillHere = document.activeElement === bar && isSameFocus;
    if (isSaved && isStillHere) focusNext(table, cell, key);
  }

  return {
    text: isShown ? draft.text : savedText,
    savedText,
    error: isShown ? draft.error : null,
    isChanged: isShown && draft.text !== savedText,
    /** Whether the save of the shown text runs. A text typed now would belong to no save. */
    isSaving: isShown && isSaving,
    changeText(text: string) {
      if (cell != null) setDraft({ cell, text, error: null });
    },
    handleKeyDown(event: KeyboardEvent) {
      const { key } = event;
      if (event.nativeEvent.isComposing || cell == null) return;
      if (key === "Escape") {
        if (draft != null) cancel(draft);
        table.api.setCellFocus(cell.id, cell.field);
      } else if (key === "Enter" || (key === "Tab" && !event.shiftKey)) {
        event.preventDefault();
        void saveAndMove(key, event.currentTarget);
      }
    },
    handleBlur({ currentTarget }: FocusEvent) {
      // If the whole window loses the focus, the bar keeps it, and the person comes back.
      if (draft == null || currentTarget === document.activeElement) return;
      // A wrong text of another cell waits there until the person comes back to it.
      if (isShown || draft.error == null) void save(draft);
    },
  };
}
