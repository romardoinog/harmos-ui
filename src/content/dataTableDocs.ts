import {
  DATA_TABLE_SECTIONS,
  type DataTableGroupName,
} from "../constants/groups";
import { type NameKind } from "../constants/nameTables";
import { type DataTableDoc } from "../types/docs.types";

const files = import.meta.glob<DataTableDoc>(
  ["./data-table/*.ts", "!./data-table/*.test.ts"],
  { eager: true, import: "default" },
);

const docs = Object.values(files).sort((a, b) => a.order - b.order);

const docsBySlug = new Map(docs.map((doc) => [doc.slug, doc]));

/** Returns a page of the data table, or null if the address is wrong. */
export function getDataTableDoc(slug: string): DataTableDoc | null {
  return docsBySlug.get(slug) ?? null;
}

/** One section of the data table pages, with its groups and their pages. */
interface DataTableSection {
  title: string;
  groups: ReadonlyArray<{
    group: DataTableGroupName;
    docs: ReadonlyArray<DataTableDoc>;
  }>;
}

/** The data table pages by section and group, for the menu and the overviews. */
export const DATA_TABLE_DOCS_BY_SECTION: ReadonlyArray<DataTableSection> =
  DATA_TABLE_SECTIONS.map(({ title, groups }) => ({
    title,
    groups: groups.map((group) => ({
      group,
      docs: docs.filter((doc) => doc.group === group),
    })),
  }));

/** Every data table page, in the order of the menu. */
export const DATA_TABLE_DOCS: ReadonlyArray<DataTableDoc> =
  DATA_TABLE_DOCS_BY_SECTION.flatMap(({ groups }) =>
    groups.flatMap((group) => group.docs),
  );

/** Says how well a page explains a name. `index` is the place of the name in the page's list. */
function getScore(doc: DataTableDoc, name: string, index: number): number {
  // The first pages only introduce a name, so every other page comes before them.
  let score = doc.group === "Start" ? -1000 - index : -index;
  for (const { text } of doc.examples) {
    if (text.includes(`\`${name}`)) score += 100;
  }
  return score;
}

/**
 * Finds the page that explains each name. If several pages list a name, the one whose examples
 * mention it most often explains it, and then the one that lists it nearest to the start.
 */
function findPages(kind: NameKind): ReadonlyMap<string, DataTableDoc> {
  const pages = new Map<string, DataTableDoc>();
  const scores = new Map<string, number>();
  for (const doc of DATA_TABLE_DOCS) {
    for (const [index, name] of (doc[kind] ?? []).entries()) {
      const score = getScore(doc, name, index);
      if (score <= (scores.get(name) ?? Number.NEGATIVE_INFINITY)) continue;
      scores.set(name, score);
      pages.set(name, doc);
    }
  }
  return pages;
}

/** The page that explains each prop, column option and method. */
export const PAGES_BY_NAME: Readonly<
  Record<NameKind, ReadonlyMap<string, DataTableDoc>>
> = {
  props: findPages("props"),
  columnOptions: findPages("columnOptions"),
  methods: findPages("methods"),
};
