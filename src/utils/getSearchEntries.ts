import { NAME_TABLES } from "../constants/nameTables";
import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS, PAGES_BY_NAME } from "../content/dataTableDocs";
import { GUIDE_DOCS } from "../content/guideDocs";
import { type DataTableDoc } from "../types/docs.types";
import { type SearchEntry } from "../types/page.types";
import { toTitleCase } from "./toTitleCase";

/** Joins the words that find a data table page. `FilterModel` finds the page about filters. */
const getDataTableWords = (doc: DataTableDoc): string => {
  const { title, group, summary, api, types = [] } = doc;
  return ["data table", title, group, summary, ...api, ...types].join(" ");
};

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
      title: toTitleCase("Data table"),
      summary: "A running table, every feature and the install.",
    },
    words: "data table data grid @romardoinog/harmos-ui-data-table",
  },
];

/** Returns one entry for every prop, column option and method of the data table that a page explains. */
const getNameEntries = (): ReadonlyArray<SearchEntry> => {
  const entries: Array<SearchEntry> = [];
  for (const { kind, id, label } of NAME_TABLES) {
    for (const [name, page] of PAGES_BY_NAME[kind]) {
      entries.push({
        result: {
          kind: "dataTable",
          slug: page.slug,
          hash: `${id}-${name}`,
          title: name,
          summary: `${label}, on the page "${page.title}"`,
        },
        words: name.toLowerCase(),
      });
    }
  }
  return entries;
};

/**
 * Returns everything that the search can find: the pages, then the names of the data table.
 * The overviews come first, so they also come first among results of the same rank.
 */
export function getSearchEntries(): ReadonlyArray<SearchEntry> {
  return [
    ...OVERVIEWS,
    ...GUIDE_DOCS.map(({ slug, title, summary }) => ({
      result: {
        kind: "guide",
        slug,
        hash: null,
        title: toTitleCase(title),
        summary,
      } as const,
      words: `${title} ${summary}`.toLowerCase(),
    })),
    ...COMPONENT_DOCS.map(
      ({ slug, title, aliases = [], summary, api, group }) => ({
        result: {
          kind: "component",
          slug,
          hash: null,
          title: toTitleCase(title),
          summary,
        } as const,
        // "ListItemButton" finds the page of `List`.
        words: [title, ...aliases, ...api, group, summary]
          .join(" ")
          .toLowerCase(),
        aliases: aliases.map((alias) => alias.toLowerCase()),
      }),
    ),
    ...DATA_TABLE_DOCS.map((doc) => ({
      result: {
        kind: "dataTable",
        slug: doc.slug,
        hash: null,
        title: toTitleCase(doc.title),
        summary: doc.summary,
      } as const,
      words: getDataTableWords(doc).toLowerCase(),
    })),
    ...getNameEntries(),
  ];
}
