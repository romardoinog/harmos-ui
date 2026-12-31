import { type DataTableEvents } from "../types/api";
import { type Table } from "./table";

/** One state that the app can control with a prop, for example the sort. */
export interface Model<Value> {
  get: () => Value;
  /** Changes nothing if the value is the same. */
  set: (value: Value) => void;
}

/**
 * Connects a state key, a `…Model` prop and its callback. If the app passes a value, that value
 * counts and the app must change it. If not, the table keeps the value. The callback and the
 * event run in both cases.
 */
export default function createModel<
  Row extends object,
  Value,
  Name extends keyof DataTableEvents,
>(
  table: Table<Row>,
  options: {
    /** Reads the prop. `undefined` means that the app does not control the value. */
    readProp: () => Value | undefined;
    readState: () => Value;
    writeState: (value: Value) => void;
    onChange: (value: Value) => void;
    /** Null for a state without an event. */
    event: {
      name: Name;
      toParams: (value: Value) => DataTableEvents[Name];
    } | null;
  },
): Model<Value> {
  const { readProp, readState, writeState, onChange, event } = options;

  function get() {
    const given = readProp();
    return given === undefined ? readState() : given;
  }

  return {
    get,
    set(value) {
      if (Object.is(get(), value)) return;
      table.store.batch(() => {
        if (readProp() === undefined) writeState(value);
        onChange(value);
        if (event != null) {
          table.events.publish(event.name, event.toParams(value));
        }
      });
    },
  };
}
