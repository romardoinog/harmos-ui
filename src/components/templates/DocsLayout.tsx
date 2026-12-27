import { Outlet } from "@tanstack/react-router";

import NavMenu, { useNavGroups } from "../organisms/NavMenu";

/** The frame of a documentation page: the menu at the left edge of the screen, and the page in the space beside it. */
export default function DocsLayout() {
  const navGroups = useNavGroups();
  return (
    <div className="flex w-full">
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto border-e border-line py-3 lg:block">
        <NavMenu {...navGroups} />
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}
