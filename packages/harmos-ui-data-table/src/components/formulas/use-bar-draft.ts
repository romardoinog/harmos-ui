import {
  type Dispatch,
  type FocusEvent,
  type KeyboardEvent,
  type SetStateAction,
  useEffect,
  useState,
} from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import getFocusGrid from "../../features/focus/utils/get-focus-grid";
import { type CellCoordinates } from "../../features/selection/types";
import useLabels from "../shell/use-labels";
import { getBarText, saveBarText } from "./bar-text";
import { nextStep, type SaveTry, startTry } from "./save-tries";

/** A text that is not saved yet. It keeps its cell, also after the focus went on. */
interface BarDraft {
  cell: CellCoordinates;
  text: string;
  /** The message for a text that is not valid. A text that the app refused has none. */
  error: string | null;
  /** Whether the check of the column or the app refused the text. */
  isRefused: boolean;
}

type DraftList = ReadonlyArray<BarDraft>;

/** A text without a change counts as saved, and the app hears nothing of it. */
const UNCHANGED = { isSaved: true, error: null };

const isSameCell = (a: CellCoordinates | null, b: CellCoordinates | null) =>
  a?.id === b?.id && a?.field === b?.field;

const leaveOut = (list: DraftList, draft: BarDraft) =>
  list.filter((item) => item !== draft);

/** Gives the focus to the cell below, or to the next one in the row. At the end it stays. */
function focusNext(table: Table, { id, field }: CellCoordinates, key: string) {
  const { rowIds, fields } = getFocusGrid(table);
  let nextId = id;
  let nextField = field;
  if (key === "Enter") nextId = rowIds[rowIds.indexOf(id) + 1] ?? id;
  else nextField = fields[fields.indexOf(field) + 1] ?? field;
  table.api.setCellFocus(nextId, nextField);
}

/** The tries to save the drafts. */
interface DraftTries {
  /** The last try of each draft. A draft without one was never tried. */
  last: WeakMap<BarDraft, SaveTry>;
  /** The tries that have not ended. */
  running: Set<SaveTry>;
}

/**
 * Holds the tries. Drops a tried text when the table saves a later edit of its cell, for example
 * from an editor, a paste or an undo, and stops its save if the app has not got it yet. When a row
 * is deleted, each text of the row goes away. A value that the app changes itself drops no text,
 * because it can be the old value that comes back after a refusal.
 */
function useDraftTries(
  setDrafts: Dispatch<SetStateAction<DraftList>>,
): DraftTries {
  const { events } = useTable();
  const [tries] = useState<DraftTries>(() => ({
    last: new WeakMap(),
    running: new Set(),
  }));
  useEffect(() => {
    function drop(
      isOutdated: (cell: CellCoordinates, leadsFrom: number) => boolean,
    ) {
      // Now and not in the update of the list, which React can run after the next save has started.
      for (const running of tries.running) {
        const { cell, leadsFrom } = running;
        if (isOutdated(cell, leadsFrom)) running.isStopped = true;
      }
      const isKept = (draft: BarDraft) => {
        const { leadsFrom = Number.POSITIVE_INFINITY } =
          tries.last.get(draft) ?? {};
        return !isOutdated(draft.cell, leadsFrom);
      };
      setDrafts((list) => (list.every(isKept) ? list : list.filter(isKept)));
    }

    const stops = [
      events.subscribe("rowUpdateSaved", ({ id, editedFields }) => {
        const step = nextStep();
        drop(
          (cell, leadsFrom) =>
            cell.id === id &&
            editedFields.includes(cell.field) &&
            leadsFrom <= step,
        );
      }),
      // A later row with the same id is another row.
      events.subscribe("rowsDelete", ({ ids }) =>
        drop((cell) => ids.includes(cell.id)),
      ),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }, [events, setDrafts, tries]);
  return tries;
}

/** Holds one draft per cell and saves each one once. Without a success, the text waits there. */
function useDrafts() {
  const table = useTable();
  const { unfitValue } = useLabels();
  const [drafts, setDrafts] = useState<DraftList>([]);
  const [saving, setSaving] = useState<DraftList>([]);
  // The drafts that a save or Escape has taken. The blur that follows must not save them again.
  const [handled] = useState(() => new WeakSet<BarDraft>());
  const tries = useDraftTries(setDrafts);

  function remove(removed: BarDraft) {
    setDrafts((list) => leaveOut(list, removed));
  }

  /** Resolves with false if the text stays in the bar. */
  async function save(current: BarDraft): Promise<boolean> {
    if (handled.has(current)) return false;
    handled.add(current);
    setSaving((list) => [...list, current]);
    const { cell, text } = current;
    const lastTry = startTry(table, cell);
    tries.last.set(current, lastTry);
    tries.running.add(lastTry);
    const isSame = text === getBarText(table, cell);
    const { isSaved, error } = isSame
      ? UNCHANGED
      : await saveBarText(table, lastTry, text, unfitValue);
    tries.running.delete(lastTry);
    setSaving((list) => leaveOut(list, current));
    if (isSaved) {
      remove(current);
      return true;
    }
    // A new object is not in `handled`, so the person can try the same text again.
    const refused = { ...current, error, isRefused: true };
    tries.last.set(refused, lastTry);
    // A text that was stopped is not in the list any more, so it does not come back.
    setDrafts((list) =>
      list.map((item) => (item === current ? refused : item)),
    );
    return false;
  }

  return {
    drafts,
    saving,
    remove,
    save,
    change(cell: CellCoordinates, text: string) {
      const draft = { cell, text, error: null, isRefused: false };
      setDrafts((list) => [
        ...list.filter((item) => !isSameCell(item.cell, cell)),
        draft,
      ]);
    },
    cancel(canceled: BarDraft) {
      handled.add(canceled);
      const lastTry = tries.last.get(canceled) ?? null;
      if (lastTry != null) lastTry.isStopped = true;
      remove(canceled);
    },
  };
}

/**
 * The text of the formula bar for a cell in view mode, and the keys that save it. Use it in the part
 * that also stays during an edit in a cell, because it holds the refused text of every cell.
 * `isInEdit` says whether the cell is in edit mode.
 */
export default function useBarDraft(
  cell: CellCoordinates | null,
  isInEdit: boolean,
) {
  const table = useTable();
  const { drafts, saving, remove, save, change, cancel } = useDrafts();
  const savedText = useTableValue((source) => getBarText(source, cell));
  let draft = drafts.find((item) => isSameCell(item.cell, cell)) ?? null;
  const isSaving = draft != null && saving.includes(draft);
  // An edit of the cell replaces a text that was never tried, or the next blur of the bar would save
  // it over the result of the edit.
  if (draft != null && isInEdit && !draft.isRefused && !isSaving) {
    remove(draft);
    draft = null;
  }

  async function saveAndMove(key: string, bar: Element) {
    if (cell == null) return;
    const isSaved = draft == null || (await save(draft));
    const { focused } = table.store.getState();
    const isSameFocus = focused?.kind === "cell" && isSameCell(focused, cell);
    // During a slow save, the person can go on to another cell or another part of the page.
    const isStillHere = document.activeElement === bar && isSameFocus;
    if (isSaved && isStillHere) focusNext(table, cell, key);
  }

  return {
    text: draft?.text ?? savedText,
    savedText,
    error: draft?.error ?? null,
    isChanged: draft != null && draft.text !== savedText,
    /** Whether the save of the shown text runs. A text typed now would belong to no save. */
    isSaving,
    changeText(text: string) {
      if (cell != null) change(cell, text);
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
      if (currentTarget === document.activeElement) return;
      for (const item of drafts) {
        // The cell of a refused text can have a newer value of the app. Only Enter or Tab tries the
        // text again, so a person who only visits the bar does not save it over that value.
        if (!item.isRefused) void save(item);
      }
    },
  };
}
