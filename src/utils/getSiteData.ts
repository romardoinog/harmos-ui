import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import { type PageDoc } from "../types/docs.types";
import {
  type ListedPage,
  type PageApi,
  type SearchEntry,
} from "../types/page.types";
import { getDataTableApi } from "./getDataTableApi";
import { getPageApi } from "./getPageApi";
import { getSearchEntries } from "./getSearchEntries";

/** The API of a page, and the place of its file in `src/content`. */
interface PageFile {
  folder: "components" | "data-table";
  slug: string;
  api: PageApi;
}

/** Everything that `scripts/writePageData.ts` writes into `src/generated`. */
export interface SiteData {
  files: ReadonlyArray<PageFile>;
  componentPages: ReadonlyArray<ListedPage<string>>;
  dataTablePages: ReadonlyArray<ListedPage<string>>;
  searchEntries: ReadonlyArray<SearchEntry>;
}

const toListedPage = (doc: PageDoc<string>): ListedPage<string> => {
  const { slug, title, group, examples } = doc;
  return { slug, title, group, hasExamples: examples.length > 0 };
};

/**
 * Collects the API of each page, the list of the pages and the entries of the search.
 * It holds the text of every page, so only a script and a test call it: an import in a component
 * would add all of that text to the JavaScript of the site.
 */
export function getSiteData(): SiteData {
  return {
    files: [
      ...COMPONENT_DOCS.map(({ slug, api }) => ({
        folder: "components" as const,
        slug,
        api: getPageApi(api, null),
      })),
      ...DATA_TABLE_DOCS.map((doc) => ({
        folder: "data-table" as const,
        slug: doc.slug,
        api: getPageApi(doc.api, getDataTableApi(doc)),
      })),
    ],
    componentPages: COMPONENT_DOCS.map(toListedPage),
    dataTablePages: DATA_TABLE_DOCS.map(toListedPage),
    searchEntries: getSearchEntries(),
  };
}
