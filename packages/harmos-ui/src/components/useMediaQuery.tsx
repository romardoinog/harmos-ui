import { useCallback, useSyncExternalStore } from "react";

/**
 * Says whether a media query matches, and follows it. Use it only where classes cannot do the
 * work, for example to render another component on a phone. The server has no screen, so it
 * takes `defaultMatches`.
 *
 * @example
 * const isPhone = useMediaQuery("(max-width: 40rem)");
 */
export default function useMediaQuery(query: string, defaultMatches = false) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => defaultMatches,
  );
}
