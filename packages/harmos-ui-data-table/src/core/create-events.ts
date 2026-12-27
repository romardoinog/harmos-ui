/** The browser event behind a table event. Set `defaultTablePrevented` to stop what the table does. */
export interface TableDomEvent {
  defaultTablePrevented?: boolean;
}

/** Receives the data of an event, and the browser event if there is one. */
export type EventHandler<Params> = (
  params: Params,
  event: TableDomEvent | null,
) => void;

/** The events of one table, by name. */
export interface Events<EventMap extends object> {
  /** Returns a function that ends the subscription. */
  subscribe: <Name extends keyof EventMap>(
    eventName: Name,
    handler: EventHandler<EventMap[Name]>,
    options?: { isFirst?: boolean },
  ) => () => void;
  publish: <Name extends keyof EventMap>(
    eventName: Name,
    params: EventMap[Name],
    event?: TableDomEvent | null,
  ) => void;
}

/**
 * Creates the events of a table. A handler with `isFirst` runs before the others, so it can
 * prevent what they do.
 */
export default function createEvents<
  EventMap extends object,
>(): Events<EventMap> {
  const handlers: {
    [Name in keyof EventMap]?: ReadonlyArray<EventHandler<EventMap[Name]>>;
  } = {};
  return {
    subscribe(eventName, handler, options) {
      const current = handlers[eventName] ?? [];
      handlers[eventName] =
        options?.isFirst === true
          ? [handler, ...current]
          : [...current, handler];
      return () => {
        handlers[eventName] = (handlers[eventName] ?? []).filter(
          (item) => item !== handler,
        );
      };
    },
    publish(eventName, params, event = null) {
      for (const handler of handlers[eventName] ?? []) handler(params, event);
    },
  };
}
