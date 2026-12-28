import { NAME_TABLES } from "../constants/nameTables";
import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS, PAGES_BY_NAME } from "../content/dataTableDocs";
import { GUIDE_DOCS } from "../content/guideDocs";
import { type DataTableDoc } from "../types/docs.types";

/** One page that the search found, or one prop, column option or method on it. */
export interface SearchResult {
  /** An `overview` is the first page of a package. Its slug is `components` or `data-table`. */
  kind: "overview" | "guide" | "component" | "dataTable";
  slug: string;
  /** The id of the place on the page. Null for the page itself. */
  hash: string | null;
  title: string;
  summary: string;
}

/** A result with the words that a search looks through, in lowercase. */
interface SearchEntry {
  result: SearchResult;
  words: string;
}

/** Joins the words that find a data table page. `FilterModel` finds the page about filters. */
function getDataTableWords(doc: DataTableDoc): string {
  const { title, group, summary, api, types = [] } = doc;
  return ["data table", title, group, summary, ...api, ...types].join(" ");
}

/** The first page of each package. The words hold the package name and other names for it. */
const OVERVIEWS: ReadonlyArray<SearchEntry> = [
  {
    result: {
      kind: "overview",
      slug: "components",
      hash: null,
      title: "Components",
      summary: "Every page of the components and the data table, by group.",
    },
    words: "components harmos ui @romardoinog/harmos-ui",
  },
  {
    result: {
      kind: "overview",
      slug: "data-table",
      hash: null,
      title: "Data table",
      summary: "A running table, every feature and the install.",
    },
    words: "data table data grid @romardoinog/harmos-ui-data-table",
  },
];

/** The overviews come first, so they also come first among results of the same rank. */
const PAGES: ReadonlyArray<SearchEntry> = [
  ...OVERVIEWS,
  ...GUIDE_DOCS.map(({ slug, title, summary }) => ({
    result: { kind: "guide", slug, hash: null, title, summary } as const,
    words: `${title} ${summary}`.toLowerCase(),
  })),
  ...COMPONENT_DOCS.map(({ slug, title, summary, api, group }) => ({
    result: { kind: "component", slug, hash: null, title, summary } as const,
    // "ListItemButton" finds the page of `List`.
    words: `${title} ${api.join(" ")} ${group} ${summary}`.toLowerCase(),
  })),
  ...DATA_TABLE_DOCS.map((doc) => ({
    result: {
      kind: "dataTable",
      slug: doc.slug,
      hash: null,
      title: doc.title,
      summary: doc.summary,
    } as const,
    words: getDataTableWords(doc).toLowerCase(),
  })),
];

/** Every prop, column option and method of the data table that a page explains. */
const NAMES: ReadonlyArray<SearchEntry> = NAME_TABLES.flatMap(
  ({ kind, id, label }) =>
    [...PAGES_BY_NAME[kind]].map(([name, page]) => ({
      result: {
        kind: "dataTable" as const,
        slug: page.slug,
        hash: `${id}-${name}`,
        title: name,
        summary: `${label}, on the page "${page.title}"`,
      },
      words: name.toLowerCase(),
    })),
);

const ENTRIES: ReadonlyArray<SearchEntry> = [...PAGES, ...NAMES];

/** The number of pages that the search shows before a person types. */
const START_PAGES = 8;

/**
 * Finds the pages, props, column options and methods that hold every word of the query.
 * A title that equals the query comes first, then a title that starts with it, then the rest.
 * An empty query returns the first pages of the site.
 * @example
 * searchPages("sort multiple")[0]?.title // → "multipleColumnsSortingMode"
 */
export function searchPages(text: string): ReadonlyArray<SearchResult> {
  const query = text.trim().toLowerCase();
  if (query === "") {
    return PAGES.slice(0, START_PAGES).map((page) => page.result);
  }
  const queryWords = query.split(/\s+/);
  const exact: Array<SearchResult> = [];
  const byStart: Array<SearchResult> = [];
  const rest: Array<SearchResult> = [];
  for (const { result, words } of ENTRIES) {
    if (!queryWords.every((word) => words.includes(word))) continue;
    const title = result.title.toLowerCase();
    if (title === query) exact.push(result);
    else if (title.startsWith(query)) byStart.push(result);
    else rest.push(result);
  }
  return [...exact, ...byStart, ...rest];
}
