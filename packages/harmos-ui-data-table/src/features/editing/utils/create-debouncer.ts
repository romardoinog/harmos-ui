/** Delays work by key. New work for a key replaces the old one. */
export interface Debouncer {
  /** Resolves with the result of the work, or with false if it never ran. */
  wait: (
    key: string,
    delayMs: number,
    run: () => Promise<boolean>,
  ) => Promise<boolean>;
  /** Runs the waiting work now. */
  flush: (key: string) => void;
  cancel: (key: string) => void;
}

/** Creates the delay behind `debounceMs`. */
export default function createDebouncer(): Debouncer {
  const waiting = new Map<string, { run: () => void; cancel: () => void }>();

  return {
    wait: (key, delayMs, run) =>
      new Promise((resolve) => {
        function finish(result: Promise<boolean> | boolean) {
          clearTimeout(timer);
          waiting.delete(key);
          resolve(result);
        }
        const timer = setTimeout(() => finish(run()), delayMs);
        waiting.set(key, {
          run: () => finish(run()),
          cancel: () => finish(false),
        });
      }),
    flush: (key) => waiting.get(key)?.run(),
    cancel: (key) => waiting.get(key)?.cancel(),
  };
}
