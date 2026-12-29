import { type Table } from "../../core/table";
import { getRowSaves } from "../../features/editing/utils/row-saves";
import { type CellCoordinates } from "../../features/selection/types";

/** One try to save a text of the formula bar. */
export interface SaveTry {
  cell: CellCoordinates;
  /**
   * The step of the start. If a save of the row runs at the start, it is the step at which that
   * save has ended, and Infinity until then. Each edit that is saved later is newer than the text.
   */
  leadsFrom: number;
  /**
   * Whether the text must not be saved any more, because of Escape, a newer edit of the cell or a
   * deleted row. It has no effect after the app has got the text.
   */
  isStopped: boolean;
}

let lastStep = 0;

/** Counts up, to tell which of two things came first. */
export function nextStep(): number {
  lastStep++;
  return lastStep;
}

/** Starts a try to save a text in a cell. Call it before the save enters the queue of the row. */
export function startTry(table: Table, cell: CellCoordinates): SaveTry {
  const earlier = getRowSaves(table).running.get(cell.id) ?? null;
  const started = { cell, leadsFrom: nextStep(), isStopped: false };
  if (earlier == null) return started;
  started.leadsFrom = Number.POSITIVE_INFINITY;
  void Promise.allSettled([earlier]).then(() => {
    started.leadsFrom = nextStep();
  });
  return started;
}
