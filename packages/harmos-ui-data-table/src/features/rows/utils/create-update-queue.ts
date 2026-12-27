/** Collects items and applies them together, at most once per interval. */
export interface UpdateQueue<Key, Item> {
  /** Applies the items now if the last ones are long enough ago. If not, they wait. */
  add: (items: ReadonlyArray<Item>, intervalMs: number) => void;
  /** Returns the items with this key that wait, in the order in which they came. */
  getWaiting: (key: Key) => ReadonlyArray<Item>;
  /** Applies what waits, and stops the timer. */
  flush: () => void;
  /** Forgets what waits. */
  clear: () => void;
}

/** Creates the queue behind `throttleRowsMs`. An interval of 0 applies each call at once. */
export default function createUpdateQueue<Key, Item>(
  readKey: (item: Item) => Key,
  apply: (items: ReadonlyArray<Item>) => void,
): UpdateQueue<Key, Item> {
  let waiting: Array<Item> = [];
  const waitingByKey = new Map<Key, Array<Item>>();
  // How many of the waiting items are in `waitingByKey`.
  let indexedCount = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function takeWaiting() {
    const items = waiting;
    waiting = [];
    waitingByKey.clear();
    indexedCount = 0;
    return items;
  }

  function applyWaiting() {
    const items = takeWaiting();
    if (items.length > 0) apply(items);
  }

  function startTimer(intervalMs: number) {
    timer = setTimeout(() => {
      timer = null;
      if (waiting.length === 0) return;
      startTimer(intervalMs);
      applyWaiting();
    }, intervalMs);
  }

  return {
    add(items, intervalMs) {
      for (const item of items) waiting.push(item);
      if (timer != null) return;
      if (intervalMs > 0) startTimer(intervalMs);
      applyWaiting();
    },
    getWaiting(key) {
      // Only here and not in `add`, so a table that never reads them does no extra work.
      for (const item of waiting.slice(indexedCount)) {
        const itemKey = readKey(item);
        const sameKey = waitingByKey.get(itemKey);
        if (sameKey == null) waitingByKey.set(itemKey, [item]);
        else sameKey.push(item);
      }
      indexedCount = waiting.length;
      return waitingByKey.get(key) ?? [];
    },
    flush() {
      if (timer != null) clearTimeout(timer);
      timer = null;
      applyWaiting();
    },
    clear() {
      takeWaiting();
    },
  };
}
