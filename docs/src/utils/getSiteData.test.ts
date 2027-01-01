import { describe, expect, it, vi } from "vitest";

import button from "../content/components/button";
import checkbox from "../content/components/checkbox";
import componentPagination from "../content/components/pagination";
import columns from "../content/data-table/columns";
import dataTablePagination from "../content/data-table/pagination";
import { type PageDoc } from "../types/docs.types";
import { getSiteData, toComponentCard } from "./getSiteData";

// The real file has an entry for each example, so a stand-in leaves examples out.
vi.mock("../content/exampleHeights.json", () => ({
  default: {
    "button/Sizes": { phone: 101, wide: 102 },
    "data-table/sorting/Basic": { phone: 201, wide: 202 },
    // None of these names an example of a page.
    "sorting/Basic": { phone: 301, wide: 302 },
    "data-table/button/Sizes": { phone: 401, wide: 402 },
    "button/NoSuchExample": { phone: 501, wide: 502 },
    "no-such-page/Sizes": { phone: 601, wide: 602 },
    Sizes: { phone: 701, wide: 702 },
  },
}));

const { files, componentCards } = getSiteData();

const getHeights = (folder: "components" | "data-table", slug: string) =>
  files.find((file) => file.folder === folder && file.slug === slug)
    ?.exampleHeights;

describe("the heights that the site data gives each page", () => {
  it.each([
    ["components" as const, "button", { Sizes: { phone: 101, wide: 102 } }],
    ["data-table" as const, "sorting", { Basic: { phone: 201, wide: 202 } }],
  ])(
    "hold only the examples with an entry, and no key for the others: %s/%s",
    (folder, slug, heights) => {
      expect(getHeights(folder, slug)).toStrictEqual(heights);
    },
  );

  it.each([
    ["components" as const, "Sizes", componentPagination],
    ["data-table" as const, "Sizes", dataTablePagination],
    ["components" as const, "Basic", checkbox],
    ["data-table" as const, "Basic", columns],
  ])(
    "are empty for a page without an entry, also if another page has one for the same file name: %s %s",
    (folder, fileName, doc) => {
      expect(doc.examples.map(({ file }) => file)).toContain(fileName);
      expect(getHeights(folder, doc.slug)).toStrictEqual({});
    },
  );

  it("leave out each entry with an unknown page or example", () => {
    const pagesWithHeights = files
      .filter((file) => Object.keys(file.exampleHeights).length > 0)
      .map(({ folder, slug }) => `${folder}/${slug}`)
      .sort();

    expect(pagesWithHeights).toEqual([
      "components/button",
      "data-table/sorting",
    ]);
  });
});

describe("the cards that the site data gives the component pages", () => {
  it("hold one card for each of the 90 component pages", () => {
    expect(componentCards).toHaveLength(90);
  });

  it("show the button page with its title, group, summary and first example", () => {
    const card = componentCards.find(
      ({ slug }: { slug: string }) => slug === "button",
    );

    expect(card).toStrictEqual({
      slug: "button",
      title: "Button",
      group: "Inputs",
      summary: button.summary,
      example: "Variants",
    });
  });
});

const SAMPLE: PageDoc<string> = {
  slug: "sample",
  title: "Sample",
  group: "Inputs",
  summary: "A page for this test.",
  api: ["Sample"],
  examples: [
    { file: "A", title: "First", text: "The first example." },
    { file: "B", title: "Second", text: "The second example." },
  ],
};

describe("the card of a component page", () => {
  it.each([
    ["the first example if the page names none", SAMPLE, "A"],
    [
      "the example that the page names",
      { ...SAMPLE, cardExample: "B" },
      "B" as const,
    ],
    ["no example if the page has none", { ...SAMPLE, examples: [] }, null],
  ])("shows %s", (_, doc, example) => {
    expect(toComponentCard(doc)).toStrictEqual({
      slug: "sample",
      title: "Sample",
      group: "Inputs",
      summary: "A page for this test.",
      example,
    });
  });

  it("refuses an empty card example name and does not take the first example", () => {
    const doc = { ...SAMPLE, cardExample: "" };

    expect(() => toComponentCard(doc)).toThrow("sample");
  });

  it("refuses a named example that the page does not have, and names both", () => {
    const doc = { ...SAMPLE, cardExample: "C" };

    expect(() => toComponentCard(doc)).toThrow("sample");
    expect(() => toComponentCard(doc)).toThrow(/\bC\b/);
  });
});
