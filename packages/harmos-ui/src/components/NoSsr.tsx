import { type ReactNode, useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

/**
 * Renders its children only in the browser, for a part that needs `window`. Pass a function if
 * the server must not even create the children.
 */
export default function NoSsr({
  children,
  fallback = null,
}: {
  children: ReactNode | (() => ReactNode);
  /** Shown on the server, and until the page is ready. */
  fallback?: ReactNode;
}) {
  const isBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!isBrowser) return fallback;
  return typeof children === "function" ? children() : children;
}
