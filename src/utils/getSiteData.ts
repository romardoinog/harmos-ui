import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import EXAMPLE_HEIGHTS from "../content/exampleHeights.json";
import { type PageDoc } from "../types/docs.types";
import {
  type ExampleHeight,
  type ExampleHeights,
  type ListedPage,
  type PageApi,
  type SearchEntry,
} from "../types/page.types";
import { getDataTableApi } from "./getDataTableApi";
import { getPageApi } from "./getPageApi";
import { getSearchEntries } from "./getSearchEntries";

/** The API of a page, the heights of its examples, and the place of its file in `src/content`. */
interface PageFile {
  folder: "components" | "data-table";
  slug: string;
  api: PageApi;
  exampleHeights: ExampleHeights;
}

/** The heights by the path of the example inside `src/examples`, for example `button/Basic`. */
const HEIGHTS = new Map<string, ExampleHeight>(Object.entries(EXAMPLE_HEIGHTS));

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

/** Returns the heights of the examples of a page. `folder` is the one of the examples, as `data-table/sorting`. */
const getExampleHeights = (
  folder: string,
  { examples }: PageDoc<string>,
): ExampleHeights => {
  const heights: Record<string, ExampleHeight> = {};
  for (const { file } of examples) {
    const height = HEIGHTS.get(`${folder}/${file}`) ?? null;
    // A new example has no measured height yet.
    if (height != null) heights[file] = height;
  }
  return heights;
};

/**
 * Collects the API and the example heights of each page, the list of the pages and the entries of the search.
 * It holds the text of every page, so only a script and a test call it: an import in a component
 * would add all of that text to the JavaScript of the site.
 */
export function getSiteData(): SiteData {
  return {
    files: [
      ...COMPONENT_DOCS.map((doc) => ({
        folder: "components" as const,
        slug: doc.slug,
        api: getPageApi(doc.api, null),
        exampleHeights: getExampleHeights(doc.slug, doc),
      })),
      ...DATA_TABLE_DOCS.map((doc) => ({
        folder: "data-table" as const,
        slug: doc.slug,
        api: getPageApi(doc.api, getDataTableApi(doc)),
        exampleHeights: getExampleHeights(`data-table/${doc.slug}`, doc),
      })),
    ],
    componentPages: COMPONENT_DOCS.map(toListedPage),
    dataTablePages: DATA_TABLE_DOCS.map(toListedPage),
    searchEntries: getSearchEntries(),
  };
}
