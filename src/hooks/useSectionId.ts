import { rootRouteId, useLocation, useMatch } from "@tanstack/react-router";

import { getSectionId, type SectionId } from "../constants/sections";

/**
 * Returns the half of the site that the open page belongs to. An address without a route belongs
 * to Harmos UI: the build writes one `404.html` for every such address, so the page for it must
 * not follow the address.
 */
export default function useSectionId(): SectionId {
  const { pathname } = useLocation();
  // The router sets `_notFound` on the root match when no route has the address. The browser
  // reads the same mark from `404.html`, so its first render equals the HTML of the file.
  const isUnknown = useMatch({
    from: rootRouteId,
    select: (match) => match._notFound === true,
  });
  return isUnknown ? "components" : getSectionId(pathname);
}
