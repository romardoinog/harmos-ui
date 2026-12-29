import { type PageKind } from "../utils/getPageLink";
import { toTitleCase } from "../utils/toTitleCase";
import { GUIDE_DOCS } from "./guideDocs";
import {
  COMPONENT_PAGES_BY_GROUP,
  DATA_TABLE_PAGES_BY_SECTION,
} from "./pageGroups";

/** One link of the menu at the side. */
export interface NavPage {
  kind: PageKind;
  slug: string;
  title: string;
  /** The address without a slash at its end. */
  path: string;
}

/** A title of the menu that opens and closes the pages and the groups below it. */
export interface NavGroup {
  /** The keys of the titles above it come first: `data-table:Features:Columns`. */
  key: string;
  title: string;
  /** The pages above the groups. */
  pages: ReadonlyArray<NavPage>;
  groups: ReadonlyArray<NavGroup>;
}

interface PageSource {
  slug: string;
  title: string;
}

function toPages(
  kind: PageKind,
  folder: string,
  docs: ReadonlyArray<PageSource>,
): ReadonlyArray<NavPage> {
  return docs.map(({ slug, title }) => {
    return {
      kind,
      slug,
      title: toTitleCase(title),
      path: `/${folder}/${slug}`,
    };
  });
}

function getOverview(slug: string): NavPage {
  return {
    kind: "overview",
    slug,
    title: toTitleCase("Overview"),
    path: `/${slug}`,
  };
}

/** The sections of the data table. A section with one group shows its pages without a second title. */
const DATA_TABLE_NAV: ReadonlyArray<NavGroup> = DATA_TABLE_PAGES_BY_SECTION.map(
  ({ title, groups }) => {
    const key = `data-table:${title}`;
    const navGroups = groups.map(({ group, docs }) => ({
      key: `${key}:${group}`,
      title: toTitleCase(group),
      pages: toPages("dataTable", "data-table", docs),
      groups: [],
    }));
    const [first] = navGroups;
    if (navGroups.length === 1 && first != null) {
      return { key, title: toTitleCase(title), pages: first.pages, groups: [] };
    }
    return { key, title: toTitleCase(title), pages: [], groups: navGroups };
  },
);

/** The menu at the side: three categories. */
export const NAV_CATEGORIES: ReadonlyArray<NavGroup> = [
  {
    key: "guides",
    title: toTitleCase("Guides"),
    pages: toPages("guide", "guides", GUIDE_DOCS),
    groups: [],
  },
  {
    key: "components",
    title: toTitleCase("Components"),
    pages: [getOverview("components")],
    groups: COMPONENT_PAGES_BY_GROUP.map(({ group, docs }) => ({
      key: `components:${group}`,
      title: toTitleCase(group),
      pages: toPages("component", "components", docs),
      groups: [],
    })),
  },
  {
    key: "data-table",
    title: toTitleCase("Data table"),
    pages: [getOverview("data-table")],
    groups: DATA_TABLE_NAV,
  },
];
