import { beforeAll, describe, expect, it } from "vitest";

import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import HEIGHTS_FILE from "../content/exampleHeights.json";
import { type ExampleDoc } from "../types/docs.types";
import { type ExampleHeights } from "../types/page.types";
import { loadPage } from "../utils/loadPage";

const HEIGHTS: ExampleHeights = HEIGHTS_FILE;

/** Every page with the start of the keys of its examples. */
const PAGES = [
  ...COMPONENT_DOCS.map(({ slug, examples }) => ({
    folder: "components" as const,
    slug,
    prefix: slug,
    examples,
  })),
  ...DATA_TABLE_DOCS.map(({ slug, examples }) => ({
    folder: "data-table" as const,
    slug,
    prefix: `data-table/${slug}`,
    examples,
  })),
];

/** The entries of the JSON file for the examples of one page, by `file`. */
function getStoredHeights(
  prefix: string,
  examples: ReadonlyArray<ExampleDoc>,
): ExampleHeights {
  return Object.fromEntries(
    examples.flatMap(({ file }) => {
      const height = HEIGHTS[`${prefix}/${file}`];
      return height == null ? [] : [[file, height] as const];
    }),
  );
}

const isPixels = (value: number) => Number.isInteger(value) && value > 0;

describe("the file with the heights of the examples", () => {
  it("names only examples that a page names", () => {
    const named = new Set(
      PAGES.flatMap(({ prefix, examples }) =>
        examples.map(({ file }) => `${prefix}/${file}`),
      ),
    );
    const keys = Object.keys(HEIGHTS);

    expect(keys.length).toBeGreaterThan(0);
    expect(keys.filter((key) => !named.has(key))).toEqual([]);
  });

  it("holds only a phone and a wide height in whole pixels above 0", () => {
    const entries = Object.entries(HEIGHTS);

    expect(entries.length).toBeGreaterThan(0);
    expect(
      entries.filter(
        ([, height]) =>
          Object.keys(height).sort().join() !== "phone,wide" ||
          !isPixels(height.phone) ||
          !isPixels(height.wide),
      ),
    ).toEqual([]);
  });
});

describe("the heights in the data of a page", () => {
  // The first import of the Markdown parser takes seconds when every test file runs at once.
  // It loads here, so no test pays for it inside its own time limit.
  beforeAll(async () => {
    await import("../components/organisms/GuideText");
  }, 30_000);

  it.each(PAGES.map((page) => [page.prefix, page] as const))(
    "are the stored ones of its own examples: %s",
    async (_, { folder, slug, prefix, examples }) => {
      const page = await loadPage(folder, slug);

      expect(page?.exampleHeights).toStrictEqual(
        getStoredHeights(prefix, examples),
      );
    },
  );

  it.each([
    ["components" as const, "button"],
    ["data-table" as const, "sorting"],
  ])("hold at least one entry: %s/%s", async (folder, slug) => {
    const page = await loadPage(folder, slug);

    expect(Object.keys(page?.exampleHeights ?? {})).not.toEqual([]);
  });

  // Both folders have a page `pagination` with an example `Sizes`.
  it.each([
    ["components" as const, "pagination/Sizes"],
    ["data-table" as const, "data-table/pagination/Sizes"],
  ])(
    "keep the own height of a file name that two pages share: %s",
    async (folder, key) => {
      const page = await loadPage(folder, "pagination");
      const stored = HEIGHTS[key];

      expect(stored).toBeDefined();
      expect(page?.exampleHeights.Sizes).toStrictEqual(stored);
    },
  );
});
