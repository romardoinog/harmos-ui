import { useLocation } from "@tanstack/react-router";

import { getSectionId, type SectionId } from "../constants/sections";
import useIsUnknownPath from "./useIsUnknownPath";

/**
 * Returns the half of the site that the open page belongs to. An address without a route belongs
 * to Harmos UI.
 */
export default function useSectionId(): SectionId {
  const { pathname } = useLocation();
  const isUnknown = useIsUnknownPath();
  return isUnknown ? "components" : getSectionId(pathname);
}
