import { useEffect, useRef } from "react";
import { Outlet, useRouter } from "@tanstack/react-router";

import { SKIP_TARGET, SKIP_TARGET_CLASS } from "../../constants/skipTarget";
import useNavGroups from "../../hooks/useNavGroups";
import { showActiveEntry } from "../../utils/showActiveEntry";
import NavMenu from "../organisms/NavMenu";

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
      <main
        {...SKIP_TARGET}
        className={`min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-10 ${SKIP_TARGET_CLASS}`}
      >
        <Outlet />
      </main>
    </div>
  );
}
