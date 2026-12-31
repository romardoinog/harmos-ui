import { type Table } from "../../../core/table";

/**
 * Resolves when the table no longer waits for the code of its formulas. An export waits for it,
 * because a table that still loads that code has the text of each formula and no computed column.
 */
export default function waitForFormulas({ store }: Table): Promise<void> {
  const isWaiting = () => store.getState().formulaEngine === "loading";
  if (!isWaiting()) return Promise.resolve();
  return new Promise((resolve) => {
    const stop = store.subscribe(() => {
      if (isWaiting()) return;
      stop();
      resolve();
    });
  });
}
