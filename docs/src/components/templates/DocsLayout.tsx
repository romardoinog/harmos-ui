import { useEffect, useRef } from "react";
import {
  type FileRoutesByPath,
  Outlet,
  useMatches,
  useRouter,
} from "@tanstack/react-router";

import { SKIP_TARGET, SKIP_TARGET_CLASS } from "../../constants/skipTarget";
import useNavGroups from "../../hooks/useNavGroups";
import { showActiveEntry } from "../../utils/showActiveEntry";
import PageFooter from "../molecules/PageFooter";
import NavMenu from "../organisms/NavMenu";

/** The width of the data table overview, which has no page navigation. */
const INDEX_WIDTH = "max-w-5xl";

/**
 * The width of an article with the page navigation beside it. From 85rem, the page navigation takes 16rem:
 * `max-w-5xl` is the 48rem of the article plus that padding.
 */
const ARTICLE_WIDTH = "max-w-3xl min-[85rem]:max-w-5xl min-[85rem]:pe-64";

/** The same for an article of 56rem: a data table page and the overview of the components. */
const WIDE_ARTICLE_WIDTH = "max-w-4xl min-[85rem]:max-w-6xl min-[85rem]:pe-64";

/**
 * The width classes of the footer by route, so that it lines up with the page above it, beside `PageToc` too. They
 * repeat the widths in `ComponentsIndexView`, `DataTableIndexView`, `DocArticle`, `GuideView` and `AgentGuideArticle`.
 */
const FOOTER_WIDTHS: Readonly<
  Partial<Record<keyof FileRoutesByPath | "__root__", string>>
> = {
  "/_docs/components/": WIDE_ARTICLE_WIDTH,
  "/_docs/data-table/": INDEX_WIDTH,
  "/_docs/components/$slug": ARTICLE_WIDTH,
  "/_docs/guides/$slug": ARTICLE_WIDTH,
  "/_docs/guides/agent-guide": ARTICLE_WIDTH,
  "/_docs/data-table/agent-guide": ARTICLE_WIDTH,
  "/_docs/data-table/$slug": WIDE_ARTICLE_WIDTH,
};

/** The frame of a documentation page: the menu at the left edge of the screen, and the page with its footer in the space beside it. */
export default function DocsLayout() {
  const navGroups = useNavGroups();
  const routeId = useMatches({
    select: (matches) => matches[matches.length - 1]?.routeId ?? "__root__",
  });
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
        // The app bar is 4rem and a line of 1px high, so a page as short as the screen needs no scroll.
        className="sticky top-16 hidden h-[calc(100dvh-4rem-1px)] w-64 shrink-0 overflow-y-auto border-e border-line py-3 lg:block"
      >
        <NavMenu {...navGroups} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main
          {...SKIP_TARGET}
          // `main` does not grow, so on a short page the footer follows the content.
          className={`px-4 pt-8 pb-8 sm:px-8 lg:px-12 lg:pt-10 ${SKIP_TARGET_CLASS}`}
        >
          <Outlet />
        </main>
        <PageFooter className={FOOTER_WIDTHS[routeId] ?? "max-w-3xl"} />
      </div>
    </div>
  );
}
