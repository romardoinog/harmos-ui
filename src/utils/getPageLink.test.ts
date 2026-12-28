import { describe, expect, it } from "vitest";

import { getPageLink, type PageKind } from "./getPageLink";

describe("the link of a page", () => {
  it.each<[PageKind, string, object]>([
    ["overview", "data-table", { to: "/data-table" }],
    ["overview", "components", { to: "/components" }],
    ["guide", "theme", { to: "/guides/$slug", params: { slug: "theme" } }],
    ["guide", "agent-guide", { to: "/guides/agent-guide" }],
    [
      "dataTable",
      "sorting",
      { to: "/data-table/$slug", params: { slug: "sorting" } },
    ],
    ["dataTable", "agent-guide", { to: "/data-table/agent-guide" }],
    [
      "component",
      "button",
      { to: "/components/$slug", params: { slug: "button" } },
    ],
  ])("%s page %s", (kind, slug, link) => {
    expect(getPageLink(kind, slug)).toEqual(link);
  });
});
