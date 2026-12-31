/** The props of a `DataTable` about undo and redo. */
export interface HistoryProps {
  /** The number of steps. 0 turns the history off. Default 30. */
  historyStackSize?: number;
  /** Runs after a step was taken back. It does not run if there was no step, or if it failed. */
  onUndo?(): void;
  /** Runs after a step was done again. It does not run if there was no step, or if it failed. */
  onRedo?(): void;
}

/** One change that a person can take back. */
export interface HistoryStep {
  /** Takes the change back. If it rejects, the step stays, so a person can try it again. */
  undo: () => void | Promise<void>;
  /** Does the change again. If it rejects, the step stays. */
  redo: () => void | Promise<void>;
  /**
   * Whether the step still fits the data. The table asks before it runs the step, and after each
   * change of the rows, the columns, the sort, the filter, the groups or the page. False removes
   * every step of that direction.
   */
  isValid: (direction: "undo" | "redo") => boolean;
}

/** The part of the state about undo and redo. The last step of a list is the next one to run. */
export interface HistoryState {
  undoSteps: ReadonlyArray<HistoryStep>;
  redoSteps: ReadonlyArray<HistoryStep>;
}

/** The methods about undo and redo. */
export interface HistoryApi {
  history: {
    /** Takes the newest step back. It resolves with false if there is none, or if it failed. */
    undo(): Promise<boolean>;
    /** Does the last undone step again. It resolves with false if there is none, or if it failed. */
    redo(): Promise<boolean>;
    /** Forgets every step. The rows do not change. */
    clear(): void;
    /** Whether there is a step to take back. */
    canUndo(): boolean;
    /** Whether there is a step to do again. */
    canRedo(): boolean;
    /**
     * Adds a step for a change that the table does not know, for example of the filter. Call it
     * before the change, for example before `updateRows`: each change checks the newest step, and
     * the earlier steps go away if that step does not expect the new values. It does nothing with
     * `historyStackSize={0}`.
     */
    add(step: HistoryStep): void;
  };
}

/** The events about undo and redo. They have no data. */
export interface HistoryEvents {
  /** A step was taken back. */
  undo: null;
  /** A step was done again. */
  redo: null;
}
