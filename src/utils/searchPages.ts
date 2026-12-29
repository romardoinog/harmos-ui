import { SEARCH_ENTRIES } from "../generated/searchEntries";
import { type SearchResult } from "../types/page.types";

/** The number of pages that the search shows before a person types. */
const START_PAGES = 8;

/**
 * Finds the pages, props, column options and methods that hold every word of the query.
 * A page whose title or alias equals the query comes first, then a page whose title or alias
 * starts with it, then the rest. An empty query returns the first pages of the site.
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
  for (const { result, words, aliases = [] } of SEARCH_ENTRIES) {
    if (!queryWords.every((word) => words.includes(word))) continue;
    const titles = [result.title.toLowerCase(), ...aliases];
    const isStart = titles.some((title) => title.startsWith(query));
    if (titles.includes(query)) exact.push(result);
    else if (isStart) byStart.push(result);
    else rest.push(result);
  }
  return [...exact, ...byStart, ...rest];
}
