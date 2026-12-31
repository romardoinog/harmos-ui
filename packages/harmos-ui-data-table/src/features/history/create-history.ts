import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type HistoryApi, type HistoryState } from "./types";
import createStacks from "./utils/create-stacks";
import subscribeHistoryEvents from "./utils/subscribe-history-events";

/** Returns an empty history. */
export function getHistoryInitialState(
  _input: InitialStateInput,
): HistoryState {
  return { undoSteps: [], redoSteps: [] };
}

/** Creates the undo and the redo of edits, pastes and the steps that the app adds. */
export default function createHistory(table: Table): FeaturePart<HistoryApi> {
  const { getState, getProps } = table.store;
  const stacks = createStacks(table);

  return {
    api: {
      history: {
        async undo() {
          if (!(await stacks.run("undo"))) return false;
          getProps().onUndo?.();
          table.events.publish("undo", null);
          return true;
        },
        async redo() {
          if (!(await stacks.run("redo"))) return false;
          getProps().onRedo?.();
          table.events.publish("redo", null);
          return true;
        },
        clear: stacks.clear,
        canUndo: () => getState().undoSteps.length > 0,
        canRedo: () => getState().redoSteps.length > 0,
        add: stacks.add,
      },
    },
    selectors: {},
    onPropsChange: stacks.trim,
    start() {
      const stops = subscribeHistoryEvents(table, stacks);
      return () => {
        for (const stop of stops) stop();
      };
    },
  };
}
