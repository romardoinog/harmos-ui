import { NAME_TABLES } from "../constants/nameTables";
import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS, PAGES_BY_NAME } from "../content/dataTableDocs";
import { GUIDE_DOCS } from "../content/guideDocs";
import { type DataTableDoc } from "../types/docs.types";

/** One page that the search found, or one prop, column option or method on it. */
export interface SearchResult {
  kind: "guide" | "component" | "dataTable";
  slug: string;
  /** The id of the place on the page. Null for the page itself. */
  hash: string | null;
  title: string;
  summary: string;
}

/** Joins the words that find a data table page. `FilterModel` finds the page about filters. */
function getDataTableWords(doc: DataTableDoc): string {
  const { title, group, summary, api, types = [] } = doc;
  return ["data table", title, group, summary, ...api, ...types].join(" ");
}

/** The pages with the words that a search looks through, in lowercase. */
const PAGES: ReadonlyArray<{ result: SearchResult; words: string }> = [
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
const NAMES: ReadonlyArray<SearchResult> = NAME_TABLES.flatMap(
  ({ kind, id, label }) =>
    [...PAGES_BY_NAME[kind]].map(([name, page]) => ({
      kind: "dataTable" as const,
      slug: page.slug,
      hash: `${id}-${name}`,
      title: name,
      summary: `${label}, on the page "${page.title}"`,
    })),
);

const MAX_RESULTS = 8;

/**
 * Finds pages by name, by an export on the page or by a word of the summary, and names of the
 * data table. A name that is the whole query comes first, then the pages, then the other names.
 */
export function searchPages(text: string): ReadonlyArray<SearchResult> {
  const query = text.trim().toLowerCase();
  if (query === "") {
    return PAGES.slice(0, MAX_RESULTS).map((page) => page.result);
  }
  const exact: Array<SearchResult> = [];
  const byTitle: Array<SearchResult> = [];
  const byWord: Array<SearchResult> = [];
  const byPart: Array<SearchResult> = [];
  for (const { result, words } of PAGES) {
    if (result.title.toLowerCase().startsWith(query)) byTitle.push(result);
    else if (words.includes(query)) byWord.push(result);
  }
  for (const result of NAMES) {
    const name = result.title.toLowerCase();
    if (name === query) exact.push(result);
    else if (name.includes(query)) byPart.push(result);
  }
  return [...exact, ...byTitle, ...byWord, ...byPart].slice(0, MAX_RESULTS);
}
