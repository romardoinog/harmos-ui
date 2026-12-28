import { linkOptions } from "@tanstack/react-router";

/** The kinds of pages that a link can open. */
// `SearchResult` has the same kinds. An import from `searchPages.ts` would load the search index with the menu.
export type PageKind = "overview" | "guide" | "component" | "dataTable";

const AGENT_GUIDE_SLUG = "agent-guide";

/**
 * Returns the link options of a page, for `Link` and `navigate`.
 * The two agent guides have static routes. If a `$slug` route builds one of their addresses, the static route matches it and the router logs a warning in development.
 * @example
 * getPageLink("guide", "theme") // → { to: "/guides/$slug", params: { slug: "theme" } }
 * getPageLink("guide", "agent-guide") // → { to: "/guides/agent-guide" }
 * getPageLink("overview", "data-table") // → { to: "/data-table" }
 */
export function getPageLink(kind: PageKind, slug: string) {
  const isAgentGuide = slug === AGENT_GUIDE_SLUG;
  switch (kind) {
    case "overview":
      if (slug === "data-table") return linkOptions({ to: "/data-table" });
      return linkOptions({ to: "/components" });
    case "guide":
      if (isAgentGuide) return linkOptions({ to: "/guides/agent-guide" });
      return linkOptions({ to: "/guides/$slug", params: { slug } });
    case "dataTable":
      if (isAgentGuide) return linkOptions({ to: "/data-table/agent-guide" });
      return linkOptions({ to: "/data-table/$slug", params: { slug } });
    case "component":
      return linkOptions({ to: "/components/$slug", params: { slug } });
  }
}
