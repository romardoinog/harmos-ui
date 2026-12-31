import { FILTER_OPERATORS } from "@romardoinog/harmos-ui-data-table";
import { beforeAll, describe, expect, it } from "vitest";

import buttonDoc from "../content/components/button";
import exportDoc from "../content/data-table/export";
import sortingDoc from "../content/data-table/sorting";
import { renderPage } from "./renderPage";

import { readFileSync } from "node:fs";
import { join } from "node:path";

const GUIDE_PATH = join(
  import.meta.dirname,
  "../content/data-table/data-source.md",
);

const SECTION_HREF = "#server-contract";

/** Returns the addresses and the texts of the links of each "On This Page" list that has links. */
const getTocLists = (html: string) => {
  return Array.from(
    html.matchAll(/<nav\b[^>]*aria-label="On This Page"[^>]*>[\s\S]*?<\/nav>/g),
    ([nav]) =>
      Array.from(
        nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g),
        ([, attributes = "", content = ""]) => ({
          href: attributes.match(/\bhref="([^"]*)"/)?.[1] ?? "",
          text: content.replace(/<[^>]+>/g, ""),
        }),
      ),
    // A closed section picker has no links in the HTML.
  ).filter((links) => links.length > 0);
};

describe("the Server contract section of /data-table/data-source", () => {
  let html = "";

  // This is the first render of the page in this file, so no earlier render has loaded the text.
  // It fails like the build does if the page shows a fallback in place of the text.
  beforeAll(async () => {
    html = await renderPage("/data-table/data-source");
  });

  it("is in the first HTML of the page with one h2", () => {
    const headings = html.match(/<h2\b[^>]*\bid="server-contract"/g) ?? [];

    expect(headings).toHaveLength(1);
  });

  it("shows the operator isAnyOf as code in a table cell", () => {
    expect(html).toMatch(
      /<td\b[^>]*>(?:(?!<\/td>)[\s\S])*?<code\b[^>]*>isAnyOf<\/code>/,
    );
  });

  it("shows the reference handler with MAX_ROWS as code", () => {
    const codeTexts = Array.from(
      html.matchAll(/<code\b[^>]*>([\s\S]*?)<\/code>/g),
      ([, content = ""]) => content.replace(/<[^>]+>/g, ""),
    );

    expect(codeTexts.some((text) => text.includes("MAX_ROWS"))).toBe(true);
  });

  it("is in each On This Page list between the last example and the API", () => {
    const lists = getTocLists(html);

    expect(lists.length).toBeGreaterThan(0);
    for (const links of lists) {
      const lastExample = links.findIndex(
        ({ text }) => text.toLowerCase() === "fresh values",
      );
      const section = links.findIndex(({ href }) => href === SECTION_HREF);
      const firstApi = links.findIndex(({ href }) => href.startsWith("#api"));

      expect(lastExample).toBeGreaterThanOrEqual(0);
      expect(section).toBeGreaterThan(lastExample);
      expect(firstApi).toBeGreaterThan(section);
    }
  });
});

describe("a page without a longer text", () => {
  it.each([
    { path: "/data-table/sorting", examples: sortingDoc.examples },
    { path: "/components/button", examples: buttonDoc.examples },
  ])(
    "has no Server contract section, and the API follows the last example: $path",
    async ({ path, examples }) => {
      const html = await renderPage(path);
      const lastExample = examples.at(-1);
      const lists = getTocLists(html);

      expect(html).not.toContain('id="server-contract"');
      expect(lastExample).toBeDefined();
      expect(lists.length).toBeGreaterThan(0);
      for (const links of lists) {
        const index = links.findIndex(
          ({ href }) => href === `#${lastExample?.file}`,
        );

        expect(index).toBeGreaterThanOrEqual(0);
        expect(links[index + 1]?.href).toMatch(/^#api/);
      }
    },
  );
});

const operators = Object.entries(FILTER_OPERATORS).flatMap(([type, list]) =>
  list.map(({ value }) => ({ type, operator: value })),
);

describe("the operator table of data-source.md", () => {
  it("has operators of the package to check", () => {
    expect(operators.length).toBeGreaterThan(0);
  });

  it.each(operators)(
    "names the operator $operator of the column type $type",
    ({ operator }) => {
      const guide = readFileSync(GUIDE_PATH, "utf8");

      expect(guide).toContain(`\`${operator}\``);
    },
  );
});

describe("the summary of the export page", () => {
  it("says that an export with a dataSource has only the loaded rows", () => {
    expect(exportDoc.summary).toMatch(
      /With a `dataSource`, the export has only the loaded rows\.$/,
    );
  });
});
