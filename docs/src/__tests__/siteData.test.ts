import { beforeAll, describe, expect, it } from "vitest";

import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import { COMPONENT_PAGES, DATA_TABLE_PAGES } from "../generated/pageList";
import { SEARCH_ENTRIES } from "../generated/searchEntries";
import { type PageDoc } from "../types/docs.types";
import { getDataTableApi } from "../utils/getDataTableApi";
import { getPageApi } from "../utils/getPageApi";
import { getSearchEntries } from "../utils/getSearchEntries";
import { loadPage } from "../utils/loadPage";

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const toListedPage = ({ slug, title, group, examples }: PageDoc<string>) => ({
  slug,
  title,
  group,
  hasExamples: examples.length > 0,
});

const toCard = ({
  slug,
  title,
  group,
  summary,
  examples,
  cardExample,
}: PageDoc<string> & { cardExample?: string }) => ({
  slug,
  title,
  group,
  summary,
  example: cardExample ?? examples[0]?.file ?? null,
});

// A failure here after a change of the content means that `bun run api` did not run.
describe("the generated files of the site", () => {
  // The first import of the Markdown parser takes seconds when every test file runs at once.
  // It loads here, so no test pays for it inside its own time limit.
  beforeAll(async () => {
    await import("../components/organisms/GuideText");
  }, 30_000);

  it.each(COMPONENT_DOCS.map((doc) => [doc.slug, doc] as const))(
    "hold the texts and the API of the component page %s",
    async (slug, doc) => {
      const page = await loadPage("components", slug);

      expect(page?.doc).toEqual(doc);
      expect(page?.api).toEqual(getPageApi(doc.api, null));
    },
  );

  it.each(DATA_TABLE_DOCS.map((doc) => [doc.slug, doc] as const))(
    "hold the texts and the API of the data table page %s",
    async (slug, doc) => {
      const page = await loadPage("data-table", slug);

      expect(page?.doc).toEqual(doc);
      expect(page?.api).toEqual(getPageApi(doc.api, getDataTableApi(doc)));
    },
  );

  it.each([
    ["component", COMPONENT_PAGES, COMPONENT_DOCS],
    ["data table", DATA_TABLE_PAGES, DATA_TABLE_DOCS],
  ])(
    "list every %s page in the order of the content, and say which has examples",
    (_, pages, docs) => {
      expect(docs.length).toBeGreaterThan(0);
      expect(pages).toEqual(docs.map(toListedPage));
    },
  );

  it("hold the card of every component page in the order of the content", async () => {
    // Loaded here, so the other tests of this file run also if the file is missing.
    const { COMPONENT_CARDS } = await import("../generated/componentCards");

    expect(COMPONENT_CARDS).toEqual(COMPONENT_DOCS.map(toCard));
  });

  it("hold every entry of the search", () => {
    expect(SEARCH_ENTRIES).toEqual(getSearchEntries());
  });
});

const SOURCE = resolve(import.meta.dirname, "..");

/** The text of every `import … from` that loads a file at run time, and of every `import()`. */
function getRuntimeImports(code: string): Array<string> {
  const staticImports = Array.from(
    code.matchAll(/^(?:import|export)\s+([^;"']*?)\s+from\s+"([^"]+)"/gm),
  )
    .filter(([, clause = ""]) => !holdsOnlyTypes(clause))
    .map((match) => match[2] ?? "");
  const lazyImports = Array.from(
    code.matchAll(/\bimport\(\s*"([^"]+)"/g),
    (match) => match[1] ?? "",
  );
  return [...staticImports, ...lazyImports];
}

/** Whether an import clause is `type …` or names only types, as `{ type A, type B }` does. */
function holdsOnlyTypes(clause: string): boolean {
  if (clause.startsWith("type ")) return true;
  if (!clause.startsWith("{")) return false;
  return clause
    .slice(1, clause.lastIndexOf("}"))
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "")
    .every((name) => name.startsWith("type "));
}

/**
 * Follows the relative imports from the router through the source text. It does not follow
 * `import.meta.glob`, which is how one page loads its own data.
 */
function walkImports(entries: ReadonlyArray<string>): {
  files: Array<string>;
  specifiers: Array<string>;
  unresolved: Array<string>;
} {
  const seen = new Set(entries.map((entry) => join(SOURCE, entry)));
  const specifiers: Array<string> = [];
  const unresolved: Array<string> = [];
  // A `Set` also visits the entries that the loop adds.
  for (const file of seen) {
    for (const specifier of getRuntimeImports(readFileSync(file, "utf8"))) {
      specifiers.push(`${relative(SOURCE, file)}: ${specifier}`);
      if (!specifier.startsWith(".")) continue;
      const base = resolve(dirname(file), specifier);
      const target = [`${base}.ts`, `${base}.tsx`].find((path) =>
        existsSync(path),
      );
      if (target != null) seen.add(target);
      else if (!/\?|\.(css|md|json)$/.test(specifier)) {
        unresolved.push(`${relative(SOURCE, file)}: ${specifier}`);
      }
    }
  }
  return {
    files: Array.from(seen, (file) => relative(SOURCE, file)),
    specifiers,
    unresolved,
  };
}

describe("the JavaScript of the site", () => {
  it("imports the views of the pages, but no file with the data of every page", () => {
    const { files, unresolved } = walkImports([
      "router.tsx",
      "routeTree.gen.ts",
    ]);

    expect(unresolved).toEqual([]);
    expect(files).toContain("components/templates/ComponentView.tsx");
    expect(files).toContain("components/organisms/SearchForm.tsx");
    expect(files).not.toContain("generated/api.ts");
    expect(files).not.toContain("content/componentDocs.ts");
    expect(files).not.toContain("content/dataTableDocs.ts");
    expect(files).not.toContain("utils/getSiteData.ts");
  });

  it("imports no file with the height of every example", () => {
    const { specifiers } = walkImports(["router.tsx", "routeTree.gen.ts"]);

    // The list holds the imports of the card, so an import of the heights there shows too.
    expect(specifiers).toContain(
      "components/organisms/ExampleCard.tsx: ../../utils/loadExample",
    );
    expect(
      specifiers.filter((entry) => entry.includes("exampleHeights.json")),
    ).toEqual([]);
  });
});
