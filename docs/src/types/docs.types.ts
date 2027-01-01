import { type DataTableGroupName, type GroupName } from "../constants/groups";

/** One example on a page. */
export interface ExampleDoc {
  /** The file in the folder of the page, without `.tsx`. The page runs it and shows its code. */
  file: string;
  title: string;
  text: string;
}

/** The hand-written part of a page with examples. The API below it comes from the types. */
export interface PageDoc<Group extends string> {
  /** The end of the address, and the folder of the examples. */
  slug: string;
  title: string;
  group: Group;
  /** One or two sentences: what it is, and when to use it. */
  summary: string;
  /** The exports whose props the page lists, the main one first. */
  api: ReadonlyArray<string>;
  examples: ReadonlyArray<ExampleDoc>;
  /**
   * The Markdown of a longer text that the page shows between the examples and the API. It starts
   * at `##`.
   */
  guide?: string;
}

/** The page of one component. */
export interface ComponentDoc extends PageDoc<GroupName> {
  /** The names that a person may still type in the search. Only the search reads them. */
  aliases?: ReadonlyArray<string>;
  /** The `file` of the example that the card on `/components` shows in place of the first one. */
  cardExample?: string;
}

/** The page of one feature of the data table. */
export interface DataTableDoc extends PageDoc<DataTableGroupName> {
  /** The place of the page inside its group. */
  order: number;
  /** The props of `DataTable` that belong to this feature, the most used first. */
  props?: ReadonlyArray<string>;
  /** The options of a column that belong to this feature. */
  columnOptions?: ReadonlyArray<string>;
  /** The methods of `apiRef` that belong to this feature. */
  methods?: ReadonlyArray<string>;
  /** The exported types that the page explains in full, for example `FilterModel`. */
  types?: ReadonlyArray<string>;
}

/** One guide. Its text is `src/content/guides/<slug>.md`. */
export interface GuideDoc {
  slug: string;
  title: string;
  summary: string;
}
