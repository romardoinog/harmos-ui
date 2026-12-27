import { type Table } from "./table";

/** Derives one value from a table, for example its visible rows. */
export type Selector<Result> = (table: Table) => Result;

/** The input of the last run of a selector, and what it returned. */
export interface LastRun<Input, Result> {
  input: Input;
  result: Result;
}

interface Memory<Input, Result> extends LastRun<Input, Result> {
  /** Null if the result is unfinished, so the next read compares the inputs again. */
  state: object | null;
  props: object;
}

let partialReads = 0;

/**
 * Tells the selectors that run now that they got an unfinished value. A step calls it when it is
 * read while it still runs, for example the sort by a formula that asks for the order of the rows.
 * Without it, the selectors would keep that value until the next change of the state.
 */
export function markPartialRead(): void {
  partialReads++;
}

function isSameInput<Input extends object>(a: Input, b: Input) {
  for (const key in b) if (!Object.is(a[key], b[key])) return false;
  return true;
}

/**
 * Creates a selector that computes again only if one of its inputs changed. The input may come only
 * from the state and the props. Each table has its own memory, so two tables on a page do not
 * disturb each other. `compute` also gets its last input and result, so it can change only a part.
 *
 * @example
 * const selectCount = createSelector(
 *   (table: Table) => ({ rows: selectRows(table) }),
 *   ({ rows }) => rows.length,
 * );
 */
export default function createSelector<Input extends object, Result>(
  readInput: (table: Table) => Input,
  compute: (
    input: Input,
    table: Table,
    last: LastRun<Input, Result> | null,
  ) => Result,
): Selector<Result> {
  const memory = new WeakMap<Table, Memory<Input, Result>>();
  return (table) => {
    const state = table.store.getState();
    const props = table.store.getProps();
    const last = memory.get(table);
    // Thousands of cells read the same selectors after each change, so most reads end here.
    if (last?.state === state && last.props === props) return last.result;
    const readsBefore = partialReads;
    const getFinishedState = () =>
      partialReads === readsBefore ? state : null;
    const input = readInput(table);
    if (last != null && isSameInput(last.input, input)) {
      last.state = getFinishedState();
      last.props = props;
      return last.result;
    }
    const result = compute(input, table, last ?? null);
    memory.set(table, { state: getFinishedState(), props, input, result });
    return result;
  };
}
