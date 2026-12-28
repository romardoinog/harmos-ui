import { type PageKind } from "../utils/getPageLink";
import { DOCS_BY_GROUP } from "./componentDocs";
import { DATA_TABLE_DOCS_BY_SECTION } from "./dataTableDocs";
import { GUIDE_DOCS } from "./guideDocs";

/** One link of the menu at the side. */
export interface NavPage {
  kind: PageKind;
  slug: string;
  title: string;
  /** The address without a slash at its end. */
  path: string;
}

/** A title that opens and closes its pages. */
export interface NavGroup {
  /** The key of the category, then the title: `components:Inputs`. */
  key: string;
  title: string;
  pages: ReadonlyArray<NavPage>;
}

/** A part of a category. Its title stays in view and is not a button. */
export interface NavSection {
  /** Null for the first part, which stands directly below the title of the category. */
  title: string | null;
  /** The pages above the groups. */
  pages: ReadonlyArray<NavPage>;
  groups: ReadonlyArray<NavGroup>;
}

/** One of the main parts of the menu. */
export interface NavCategory {
  key: string;
  title: string;
  sections: ReadonlyArray<NavSection>;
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
    return { kind, slug, title, path: `/${folder}/${slug}` };
  });
}

function getOverview(slug: string): NavPage {
  return { kind: "overview", slug, title: "Overview", path: `/${slug}` };
}

/** The sections of the data table. A section with one group shows its pages without a second title. */
const DATA_TABLE_NAV: ReadonlyArray<NavSection> =
  DATA_TABLE_DOCS_BY_SECTION.map(({ title, groups }) => {
    const navGroups = groups.map(({ group, docs }) => ({
      key: `data-table:${group}`,
      title: group,
      pages: toPages("dataTable", "data-table", docs),
    }));
    const [first] = navGroups;
    if (navGroups.length === 1 && first != null) {
      return { title, pages: first.pages, groups: [] };
    }
    return { title, pages: [], groups: navGroups };
  });

/** The menu at the side: three categories. */
export const NAV_CATEGORIES: ReadonlyArray<NavCategory> = [
  {
    key: "guides",
    title: "Guides",
    sections: [
      {
        title: null,
        pages: toPages("guide", "guides", GUIDE_DOCS),
        groups: [],
      },
    ],
  },
  {
    key: "components",
    title: "Components",
    sections: [
      {
        title: null,
        pages: [getOverview("components")],
        groups: DOCS_BY_GROUP.map(({ group, docs }) => ({
          key: `components:${group}`,
          title: group,
          pages: toPages("component", "components", docs),
        })),
      },
    ],
  },
  {
    key: "data-table",
    title: "Data table",
    sections: [
      { title: null, pages: [getOverview("data-table")], groups: [] },
      ...DATA_TABLE_NAV,
    ],
  },
];
