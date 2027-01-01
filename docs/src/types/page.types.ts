import {
  type ApiComponentCore,
  type ApiFunction,
  type ApiProp,
  type ApiTable,
  type PageLink,
} from "./api.types";
import { type PageDoc } from "./docs.types";

/*
 * What the browser loads for a page with examples. `scripts/writePageData.ts` writes it into
 * `src/generated`, so a page brings its own texts and its own API and not the ones of every page.
 */

/** One prop, option, method or member with the texts that the page shows. */
export interface ApiRow extends ApiProp {
  /** The name, with a `?` after an optional member of a type. */
  label: string;
}

/** The page that explains each name. */
export type PageLinks = Readonly<Record<string, PageLink>>;

/** A component that another one is built with, and the component page that holds its API. */
export interface BuiltWithLink {
  name: string;
  /** The slug of the page, for example `calendar`. */
  slug: string;
}

/** One component in the API of a page. */
export interface PageComponent extends ApiComponentCore {
  props: ReadonlyArray<ApiRow>;
  builtWith: ReadonlyArray<BuiltWithLink>;
}

/** One table in the API of a data table page. */
export interface PageTable
  extends Pick<ApiTable, "id" | "title" | "description" | "code"> {
  members: ReadonlyArray<ApiRow>;
  /** Null on a page that explains the names itself. */
  pages: PageLinks | null;
}

/** The API of one page. */
export interface PageApi {
  /** The import of the first exports. Null if the page has no export. */
  importCode: string | null;
  /** `DataTable` with every prop. Only the page with all names has it. */
  main: PageComponent | null;
  /** The page that explains each prop of `main`. */
  propPages: PageLinks | null;
  /** Empty on a component page. */
  tables: ReadonlyArray<PageTable>;
  components: ReadonlyArray<PageComponent>;
  functions: ReadonlyArray<ApiFunction>;
}

/** The height of an example in pixels, measured before anyone uses it. */
export interface ExampleHeight {
  /** In a window of 375 pixels with a touch screen. */
  phone: number;
  /** In a window of 1440 pixels with a mouse. */
  wide: number;
}

/** The heights of the examples of one page, by the `file` of the example. */
export type ExampleHeights = Readonly<Record<string, ExampleHeight>>;

/** The data of one page: the hand-written part, the API and the heights of its examples. */
export interface PageData {
  doc: PageDoc<string>;
  api: PageApi;
  exampleHeights: ExampleHeights;
}

/** One page in the menu and in the lists of pages. */
export interface ListedPage<Group extends string> {
  slug: string;
  title: string;
  group: Group;
  hasExamples: boolean;
}

/** The card of one component page on `/components`. */
export interface ComponentCardData<Group extends string> {
  slug: string;
  title: string;
  group: Group;
  summary: string;
  /** The `file` of the example that the card shows. Null for a page without examples. */
  example: string | null;
}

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
export interface SearchEntry {
  result: SearchResult;
  words: string;
  /** Other names of the page, in lowercase. The search ranks each one like the title. */
  aliases?: ReadonlyArray<string>;
}
