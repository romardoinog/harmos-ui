import { type RowId } from "../../rows/types";
import { type HistoryStep } from "../types";

/** The rows that a paste, an undo or a redo saved, by id. */
export type SavedRows = ReadonlyMap<RowId, object>;

interface WaitingStep {
  step: HistoryStep;
  /** The one saved row of the step. Null for a paste. */
  saved: { id: RowId; newRow: object } | null;
}

/**
 * The steps of the rows that are saved while a paste, an undo or a redo runs. Only its end tells
 * which rows are its own, and the other ones are edits of a person.
 */
export interface WaitingSteps {
  add: (step: HistoryStep, id: RowId, newRow: object) => void;
  isPasting: () => boolean;
  /** Resolves after the last running paste. */
  waitForPastes: () => Promise<void>;
  startPaste: () => void;
  /** Puts the step of a paste in the place of its rows. Null if the paste has no step. */
  endPaste: (rows: SavedRows, step: HistoryStep | null) => void;
  /** Takes the rows of an undo or a redo out, with the edits that it wrote over. */
  endRun: (rows: SavedRows) => void;
  /** Returns the steps in their order, and forgets them. */
  takeAll: () => ReadonlyArray<HistoryStep>;
}

/** Leaves the own rows out, and tells which other steps came after the own save of their row. */
function splitSteps(steps: ReadonlyArray<WaitingStep>, rows: SavedRows) {
  const passedIds = new Set<RowId>();
  const earlier: Array<WaitingStep> = [];
  const later: Array<WaitingStep> = [];
  for (const waiting of steps) {
    const { saved } = waiting;
    // The save gives the same object to its event and to its caller, also for a second save.
    if (saved != null && rows.get(saved.id) === saved.newRow) {
      passedIds.add(saved.id);
    } else if (saved != null && passedIds.has(saved.id)) later.push(waiting);
    else earlier.push(waiting);
  }
  return { earlier, later };
}

/** Creates the list of the steps that wait. */
export default function createWaitingSteps(): WaitingSteps {
  let steps: Array<WaitingStep> = [];
  // A second paste can start before the first one is saved.
  let runningPastes = 0;
  let waiters: Array<() => void> = [];

  return {
    add(step, id, newRow) {
      steps.push({ step, saved: { id, newRow } });
    },
    isPasting: () => runningPastes > 0,
    async waitForPastes() {
      if (runningPastes === 0) return;
      await new Promise<void>((resolve) => waiters.push(resolve));
    },
    startPaste() {
      runningPastes++;
    },
    endPaste(rows, step) {
      runningPastes--;
      const { earlier, later } = splitSteps(steps, rows);
      const paste = step == null ? [] : [{ step, saved: null }];
      steps = [...earlier, ...paste, ...later];
      if (runningPastes > 0) return;
      for (const resolve of waiters) resolve();
      waiters = [];
    },
    endRun(rows) {
      const { earlier, later } = splitSteps(steps, rows);
      const kept = earlier.filter(
        ({ saved }) => saved == null || !rows.has(saved.id),
      );
      steps = [...kept, ...later];
    },
    takeAll() {
      const taken = steps.map(({ step }) => step);
      steps = [];
      return taken;
    },
  };
}
