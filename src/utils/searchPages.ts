import { SEARCH_ENTRIES } from "../generated/searchEntries";
import { type SearchResult } from "../types/page.types";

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
    return SEARCH_ENTRIES.slice(0, START_PAGES).map(({ result }) => result);
  }
  const queryWords = query.split(/\s+/);
  const exact: Array<SearchResult> = [];
  const byStart: Array<SearchResult> = [];
  const rest: Array<SearchResult> = [];
  for (const { result, words } of SEARCH_ENTRIES) {
    if (!queryWords.every((word) => words.includes(word))) continue;
    const title = result.title.toLowerCase();
    if (title === query) exact.push(result);
    else if (title.startsWith(query)) byStart.push(result);
    else rest.push(result);
  }
  return [...exact, ...byStart, ...rest];
}
