import { rootRouteId, useMatch } from "@tanstack/react-router";

/**
 * Returns true if no route has the open address. The build writes one `404.html` for every such
 * address, so a component that is part of that page must not follow the address.
 */
export default function useIsUnknownPath(): boolean {
  // The router sets `_notFound` on the root match when no route has the address. The browser
  // reads the same mark from `404.html`, so its first render equals the HTML of the file.
  return useMatch({
    from: rootRouteId,
    select: (match) => match._notFound === true,
  });
}
