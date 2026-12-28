import { type Table } from "../../../core/table";
import { waitForRowSaves } from "../../editing/utils/row-saves";
import { type RowId } from "../../rows/types";
import { type HistoryStep } from "../types";
import createWaitingSteps, {
  type SavedRows,
  type WaitingSteps,
} from "./create-waiting-steps";

type Direction = "undo" | "redo";

const DEFAULT_SIZE = 30;

const STACKS = {
  undo: { from: "undoSteps", to: "redoSteps" },
  redo: { from: "redoSteps", to: "undoSteps" },
} as const;

/** The steps that a person can take back or do again. */
export interface HistoryStacks {
  getSize: () => number;
  /** Adds a step of the app. It does nothing while a step runs, which can cause the call. */
  add: (step: HistoryStep) => void;
  /** Adds the step of one saved row. While a paste or a step runs, it waits for the end. */
  addSaved: (step: HistoryStep, id: RowId, newRow: object) => void;
  startPaste: () => void;
  /** Adds the step of a paste. Null if there is nothing to take back. */
  endPaste: (rows: SavedRows, step: HistoryStep | null) => void;
  /** Names the rows that the running step saves. The step can still fill the map. */
  setOwnRows: (rows: SavedRows) => void;
  clear: () => void;
  /** Drops the steps that no longer fit the data. */
  validate: () => void;
  /** Takes away the oldest steps that the size no longer allows. */
  trim: () => void;
  /** Resolves with false if there is no step, or if it failed. */
  run: (direction: Direction) => Promise<boolean>;
}

/** Runs tasks one after the other, for example for two quick key presses. */
function createQueue() {
  let last: Promise<unknown> = Promise.resolve();
  return <Result>(run: () => Promise<Result>): Promise<Result> => {
    async function runAfter(before: Promise<unknown>) {
      // The caller of the task before handles its error.
      await Promise.allSettled([before]);
      return run();
    }
    const current = runAfter(last);
    last = current;
    return current;
  };
}

/** Changes the two lists of steps in the state. */
function createLists({ getState, getProps, setState }: Table["store"]) {
  const getSize = () => getProps().historyStackSize ?? DEFAULT_SIZE;
  const keepNewest = (steps: ReadonlyArray<HistoryStep>) =>
    steps.slice(Math.max(0, steps.length - getSize()));

  /** Drops a whole list if its next step no longer fits, because the others build on it. */
  function dropMisfits() {
    const { undoSteps, redoSteps } = getState();
    if (undoSteps.at(-1)?.isValid("undo") === false) {
      setState({ undoSteps: [] });
    }
    if (redoSteps.at(-1)?.isValid("redo") === false) {
      setState({ redoSteps: [] });
    }
  }

  return {
    getSize,
    dropMisfits,
    /** Returns the next step that still fits the data. */
    getNext(direction: Direction) {
      dropMisfits();
      return getState()[STACKS[direction].from].at(-1) ?? null;
    },
    clear: () => setState({ undoSteps: [], redoSteps: [] }),
    push(step: HistoryStep) {
      if (getSize() <= 0) return;
      const undoSteps = keepNewest([...getState().undoSteps, step]);
      setState({ undoSteps, redoSteps: [] });
    },
    /** Moves a step that ran to the other list. */
    move(step: HistoryStep, direction: Direction) {
      const { from, to } = STACKS[direction];
      const state = getState();
      setState({
        [from]: state[from].filter((item) => item !== step),
        [to]: keepNewest([...state[to], step]),
      });
    },
    trim() {
      const { undoSteps, redoSteps } = getState();
      if (undoSteps.length > getSize() || redoSteps.length > getSize()) {
        setState({
          undoSteps: keepNewest(undoSteps),
          redoSteps: keepNewest(redoSteps),
        });
      }
    },
  };
}

/** Runs a step. Resolves with false if it failed. */
async function runStep(step: HistoryStep, direction: Direction) {
  try {
    await step[direction]();
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

/** Waits for the edits that still save, because the newest one is the next step to take back. */
async function waitForSteps(table: Table, waiting: WaitingSteps) {
  do {
    await waiting.waitForPastes();
    await waitForRowSaves(table);
    // A paste can start while the last saves end.
  } while (waiting.isPasting());
}

/** Creates the two stacks. The last step of a stack is the next one to run. */
export default function createStacks(table: Table): HistoryStacks {
  const enqueue = createQueue();
  const lists = createLists(table.store);
  const waiting = createWaitingSteps();
  let isRunning = false;
  let ownRows: SavedRows | null = null;

  const isBusy = () => isRunning || waiting.isPasting();

  function addWaiting() {
    if (isBusy()) return;
    for (const step of waiting.takeAll()) lists.push(step);
  }

  async function runNext(direction: Direction) {
    await waitForSteps(table, waiting);
    const step = lists.getNext(direction);
    if (step == null) return false;
    isRunning = true;
    const isDone = await runStep(step, direction);
    isRunning = false;
    // A step that failed stays, so a person can try it again.
    if (isDone) lists.move(step, direction);
    if (ownRows != null) waiting.endRun(ownRows);
    ownRows = null;
    addWaiting();
    return isDone;
  }

  return {
    getSize: lists.getSize,
    add(step) {
      if (!isRunning) lists.push(step);
    },
    addSaved(step, id, newRow) {
      // A step of the app does not name its rows, so each saved row can be one of them.
      if (isRunning && ownRows == null) return;
      waiting.add(step, id, newRow);
      addWaiting();
    },
    startPaste: waiting.startPaste,
    endPaste(rows, step) {
      waiting.endPaste(rows, step);
      addWaiting();
    },
    setOwnRows(rows) {
      ownRows = rows;
    },
    clear() {
      waiting.takeAll();
      lists.clear();
    },
    validate() {
      // A paste or a step changes the rows, which the newest step would not expect.
      if (!isBusy()) lists.dropMisfits();
    },
    trim: lists.trim,
    run: (direction) => enqueue(() => runNext(direction)),
  };
}
