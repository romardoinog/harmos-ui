/** Holds the state and the latest props of one table, outside of React. */
export interface Store<State extends object, Props extends object> {
  getState: () => State;
  getProps: () => Props;
  /** Merges the patch into the state and tells the subscribers. */
  setState: (patch: Partial<State>) => void;
  /** Takes the props of the last render. The root calls it before the browser paints. */
  setProps: (props: Props) => void;
  subscribe: (listener: () => void) => () => void;
  /** Runs several changes and tells the subscribers once. */
  batch: (run: () => void) => void;
}

function hasChange<State extends object>(state: State, patch: Partial<State>) {
  for (const key in patch) {
    if (!Object.is(state[key], patch[key])) return true;
  }
  return false;
}

/**
 * Creates the store of a table. A cell subscribes to the part it shows, so a change of one cell
 * does not render the others.
 */
export default function createStore<State extends object, Props extends object>(
  initialState: State,
  initialProps: Props,
): Store<State, Props> {
  const listeners = new Set<() => void>();
  let state = initialState;
  let props = initialProps;
  let batchDepth = 0;
  let isDirty = false;

  function notify() {
    isDirty = true;
    if (batchDepth > 0) return;
    isDirty = false;
    for (const listener of [...listeners]) listener();
  }

  return {
    getState: () => state,
    getProps: () => props,
    setState(patch) {
      if (!hasChange(state, patch)) return;
      state = { ...state, ...patch };
      notify();
    },
    setProps(next) {
      if (Object.is(props, next)) return;
      props = next;
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    batch(run) {
      batchDepth++;
      try {
        run();
      } finally {
        batchDepth--;
        if (batchDepth === 0 && isDirty) notify();
      }
    },
  };
}
