import { useEffect, useRef } from "react";
import { Outlet, useRouter } from "@tanstack/react-router";

import NavMenu, { useNavGroups } from "../organisms/NavMenu";

/**
 * Moves the entry of the open page to the middle of the sidebar, if it is out of view.
 * It sets `scrollTop`, because `scrollIntoView` would also scroll the page.
 */
function showActiveEntry(sidebar: HTMLElement) {
  // The router sets `aria-current` on the link of the open page.
  const entry = sidebar.querySelector('[aria-current="page"]');
  if (entry == null) return;
  const box = sidebar.getBoundingClientRect();
  const { top, bottom, height } = entry.getBoundingClientRect();
  // On a narrow screen the sidebar is hidden and every size is 0, so this also returns.
  if (top >= box.top && bottom <= box.bottom) return;
  sidebar.scrollTop += top - box.top - (box.height - height) / 2;
}

/** The frame of a documentation page: the menu at the left edge of the screen, and the page in the space beside it. */
export default function DocsLayout() {
  const navGroups = useNavGroups();
  const router = useRouter();
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (sidebar == null) return;
    showActiveEntry(sidebar);
    // After Back, the router restores the old scroll position of the sidebar just before it calls
    // this listener. An effect that follows the address would run too early.
    return router.subscribe("onRendered", ({ pathChanged }) => {
      if (pathChanged) showActiveEntry(sidebar);
    });
  }, [router]);

  return (
    <div className="flex w-full">
      <aside
        ref={sidebarRef}
        className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto border-e border-line py-3 lg:block"
      >
        <NavMenu {...navGroups} />
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}
