import { useState } from "react";
import { trimPathRight, useLocation } from "@tanstack/react-router";

import { NAV_CATEGORIES, type NavGroup } from "../content/navCategories";

/** The open parts of the menu, and the function that opens or closes one. */
export interface NavGroups {
  /** The keys of the open titles. */
  openKeys: ReadonlySet<string>;
  onToggle: (key: string, open: boolean) => void;
}

/** These two are short while their groups are closed, so they start open on every page. */
const OPEN_AT_START: ReadonlyArray<string> = ["guides", "components"];

/** Returns the keys of every title above a page, from the category down. Empty if no group has the page. */
function getKeysOf(
  pathname: string,
  groups: ReadonlyArray<NavGroup> = NAV_CATEGORIES,
): ReadonlyArray<string> {
  for (const group of groups) {
    if (group.pages.some(({ path }) => path === pathname)) return [group.key];
    const keys = getKeysOf(pathname, group.groups);
    if (keys.length > 0) return [group.key, ...keys];
  }
  return [];
}

/**
 * Keeps the open parts of the menu, and opens every title above the new page after a navigation.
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
