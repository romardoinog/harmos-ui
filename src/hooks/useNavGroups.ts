import { useState } from "react";
import { trimPathRight, useLocation } from "@tanstack/react-router";

import { NAV_CATEGORIES, type NavPage } from "../content/navCategories";

/** The open parts of the menu, and the function that opens or closes one. */
export interface NavGroups {
  /** The keys of the open categories and groups. */
  openKeys: ReadonlySet<string>;
  onToggle: (key: string, open: boolean) => void;
}

/** These two are short while their groups are closed, so they start open on every page. */
const OPEN_AT_START: ReadonlyArray<string> = ["guides", "components"];

/** Returns the keys of the category and the group that hold a page. */
function getKeysOf(pathname: string): ReadonlyArray<string> {
  const hasPage = ({ pages }: { pages: ReadonlyArray<NavPage> }) =>
    pages.some(({ path }) => path === pathname);
  for (const { key, sections } of NAV_CATEGORIES) {
    for (const section of sections) {
      if (hasPage(section)) return [key];
      const group = section.groups.find(hasPage);
      if (group != null) return [key, group.key];
    }
  }
  return [];
}

/**
 * Keeps the open parts of the menu, and opens the category and the group of the new page after a navigation.
 * Call it in a component that stays mounted: the drawer on a phone unmounts `NavMenu` when it closes, and state inside `NavMenu` would be lost.
 */
export default function useNavGroups(): NavGroups {
  // As in `NavMenu`: the path without the slash at its end.
  const pathname = trimPathRight(useLocation().pathname);
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(
    () => new Set([...OPEN_AT_START, ...getKeysOf(pathname)]),
  );
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Only a navigation opens parts, so a part that a person closes on the same page stays closed.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    const next = new Set([...openKeys, ...getKeysOf(pathname)]);
    if (next.size > openKeys.size) setOpenKeys(next);
  }

  function handleToggle(key: string, open: boolean) {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (open) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  return { openKeys, onToggle: handleToggle };
}
